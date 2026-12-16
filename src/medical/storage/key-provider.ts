import type { DatabaseKeyProvider } from './connection';

/** Native adapter must use device-only protected storage and a CSPRNG. */
export interface KeyVault {
    read(): Promise<string | null>;
    writeNew(key: string): Promise<void>;
    randomBytes(length: number): Promise<Uint8Array>;
}

export type DatabasePresence = 'absent' | 'present' | 'unknown';

export class KeyProvisionError extends Error {
    constructor(public readonly code: 'recovery-required' | 'vault-unavailable') {
        super(code);
        this.name = 'KeyProvisionError';
    }
}

const valid = (key: string | null): key is string => key !== null && /^[0-9a-f]{64}$/.test(key);

/**
 * Provision only on explicit initialization. A missing key for an existing DB
 * is a recovery condition, never a reason to create a replacement.
 * One instance must own provisioning for the entire process.
 */
export class MedicalKeyProvider implements DatabaseKeyProvider {
    private pending: Promise<void> | null = null;

    constructor(
        private readonly vault: KeyVault,
        private readonly databasePresence: () => Promise<DatabasePresence>,
    ) {}

    async readKey(): Promise<string | null> {
        try {
            const key = await this.vault.read();
            return valid(key) ? key : null;
        } catch {
            throw new KeyProvisionError('vault-unavailable');
        }
    }

    initialize(): Promise<void> {
        if (this.pending) return this.pending;
        const task = this.provision().finally(() => {
            this.pending = null;
        });
        this.pending = task;
        return task;
    }

    private async provision(): Promise<void> {
        try {
            const existing = await this.vault.read();
            if (valid(existing)) return;
            if (existing !== null || (await this.databasePresence()) !== 'absent') {
                throw new KeyProvisionError('recovery-required');
            }
            const bytes = await this.vault.randomBytes(32);
            try {
                if (bytes.length !== 32) throw new KeyProvisionError('vault-unavailable');
                const key = Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
                // Recheck immediately before the native create-only operation.
                if ((await this.databasePresence()) !== 'absent') {
                    throw new KeyProvisionError('recovery-required');
                }
                await this.vault.writeNew(key);
                if ((await this.vault.read()) !== key) {
                    throw new KeyProvisionError('vault-unavailable');
                }
            } finally {
                bytes.fill(0);
            }
        } catch (error) {
            if (error instanceof KeyProvisionError) throw error;
            throw new KeyProvisionError('vault-unavailable');
        }
    }
}
