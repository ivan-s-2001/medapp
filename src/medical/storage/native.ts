import { openDatabaseAsync } from 'expo-sqlite';

import { openProtectedConnection } from './connection';
import type { DatabaseKeyProvider, SqlConnection, SqlValue } from './connection';

export const MEDICAL_DATABASE_NAME = 'medapp.db';

/**
 * Native development build with SQLCipher required. No module-level open.
 * Do not mount this in the app until a native key provider and lock lifecycle
 * have passed P1 acceptance. PDF encryption is a separate requirement.
 */
export function openMedicalDatabase(keys: DatabaseKeyProvider): Promise<SqlConnection> {
    return openProtectedConnection(async () => {
        const db = await openDatabaseAsync(MEDICAL_DATABASE_NAME, { useNewConnection: true });
        return {
            exec: (sql) => db.execAsync(sql),
            first: <T>(sql: string, params: SqlValue[] = []) => db.getFirstAsync<T>(sql, params),
            all: <T>(sql: string, params: SqlValue[] = []) => db.getAllAsync<T>(sql, params),
            run: async (sql, params = []) => {
                await db.runAsync(sql, params);
            },
            close: () => db.closeAsync(),
        };
    }, keys);
}
