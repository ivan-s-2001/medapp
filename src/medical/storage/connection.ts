import { APPLICATION_ID, INITIAL_SCHEMA, SCHEMA_VERSION } from './schema';

export type SqlValue = string | number | null;

export interface SqlConnection {
    exec(sql: string): Promise<void>;
    first<T>(sql: string, params?: SqlValue[]): Promise<T | null>;
    all<T>(sql: string, params?: SqlValue[]): Promise<T[]>;
    run(sql: string, params?: SqlValue[]): Promise<void>;
    close(): Promise<void>;
}

/**
 * Provisioning is intentionally separate. The implementation must use a native
 * secure key store, not preferences, constants, an environment variable or a
 * password saved in the DB. No key is created or overwritten here.
 */
export interface DatabaseKeyProvider {
    readKey(): Promise<string | null>;
}

export type StorageErrorCode =
    | 'key-unavailable'
    | 'cipher-unavailable'
    | 'foreign-keys-unavailable'
    | 'foreign-database'
    | 'unsupported-version'
    | 'integrity-failed'
    | 'open-failed';

export class StorageError extends Error {
    constructor(public readonly code: StorageErrorCode) {
        super(code);
        this.name = 'StorageError';
    }
}

async function verifyIntegrity(db: SqlConnection): Promise<void> {
    const results = await db.all<{ quick_check: string }>('PRAGMA quick_check');
    if (
        results.length !== 1 ||
        results[0].quick_check !== 'ok' ||
        (await db.all('PRAGMA foreign_key_check')).length !== 0
    ) {
        throw new StorageError('integrity-failed');
    }
}

async function migrate(db: SqlConnection): Promise<void> {
    // Migrations run before a connection is exposed to repositories. Do not
    // use an Expo helper which opens a second connection without its key.
    await db.exec('BEGIN IMMEDIATE');
    try {
        const version = await db.first<{ user_version: number }>('PRAGMA user_version');
        const appId = await db.first<{ application_id: number }>('PRAGMA application_id');
        if (!version || !appId) throw new StorageError('integrity-failed');

        if (version.user_version === 0) {
            const objects = await db.first<{ count: number }>(
                "SELECT count(*) AS count FROM sqlite_master WHERE name NOT LIKE 'sqlite_%'",
            );
            if (!objects || objects.count !== 0 || appId.application_id !== 0) {
                throw new StorageError('foreign-database');
            }
            await db.exec(INITIAL_SCHEMA);
            await db.exec('PRAGMA application_id = ' + APPLICATION_ID);
            await db.exec('PRAGMA user_version = ' + SCHEMA_VERSION);
        } else {
            if (appId.application_id !== APPLICATION_ID) {
                throw new StorageError('foreign-database');
            }
            if (version.user_version !== SCHEMA_VERSION) {
                // Add tested forward migrations here; never reset an unknown DB.
                throw new StorageError('unsupported-version');
            }
        }

        await verifyIntegrity(db);
        await db.exec('COMMIT');
    } catch (error) {
        await db.exec('ROLLBACK').catch(() => undefined);
        throw error;
    }
}

/**
 * Fail closed on a missing key, regular SQLite, incorrect key, foreign database,
 * unsupported schema or integrity error. No plaintext fallback, reset or rekey.
 * Only call from the future authenticated storage lifecycle.
 */
export async function openProtectedConnection(
    open: () => Promise<SqlConnection>,
    keys: DatabaseKeyProvider,
): Promise<SqlConnection> {
    let key: string | null;
    try {
        key = await keys.readKey();
    } catch {
        throw new StorageError('key-unavailable');
    }
    // A 32-byte random key encoded as hex; the native provider owns generation.
    if (!key || !/^[0-9a-f]{64}$/.test(key)) {
        throw new StorageError('key-unavailable');
    }

    let db: SqlConnection | undefined;
    try {
        db = await open();
        const cipher = await db.first<{ cipher_version: string }>('PRAGMA cipher_version');
        if (!cipher?.cipher_version?.trim()) throw new StorageError('cipher-unavailable');

        // SQLCipher raw-key syntax. Strict hex validation above prevents SQL injection.
        await db.exec(`PRAGMA key = "x'${key}'"`);
        key = null;
        // Force page authentication before schema mutation or migration.
        await db.first('SELECT count(*) FROM sqlite_master');
        await db.exec('PRAGMA foreign_keys = ON');
        const foreignKeys = await db.first<{ foreign_keys: number }>('PRAGMA foreign_keys');
        if (foreignKeys?.foreign_keys !== 1) {
            throw new StorageError('foreign-keys-unavailable');
        }
        await db.exec('PRAGMA temp_store = MEMORY');
        await db.exec('PRAGMA secure_delete = ON');
        await migrate(db);
        return db;
    } catch (error) {
        // Never attach underlying SQL or native error text: it may contain a key.
        if (db) await db.close().catch(() => undefined);
        if (error instanceof StorageError) throw error;
        throw new StorageError('open-failed');
    }
}
