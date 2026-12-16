import { Database } from 'bun:sqlite';
import { strict as assert } from 'node:assert';

import { INITIAL_SCHEMA } from '../src/medical/storage/schema';
import { ArchiveRepository } from '../src/medical/archive/repository';
import type { SqlConnection, SqlValue } from '../src/medical/storage/connection';
import type { MedicalEvent } from '../src/medical/archive/types';

// This is a synthetic in-memory relational test, NOT evidence of encryption.
const raw = new Database(':memory:');
raw.exec('PRAGMA foreign_keys = ON');
raw.exec(INITIAL_SCHEMA);

const db: SqlConnection = {
    exec: async (sql) => {
        raw.exec(sql);
    },
    first: async <T>(sql: string, params: SqlValue[] = []) =>
        (raw.query(sql).get(...params) as T | null) ?? null,
    all: async <T>(sql: string, params: SqlValue[] = []) => raw.query(sql).all(...params) as T[],
    run: async (sql, params = []) => {
        raw.query(sql).run(...params);
    },
    close: async () => {
        raw.close();
    },
};

const id = (n: number) => '00000000-0000-4000-8000-' + String(n).padStart(12, '0');
const now = 1760000000000;
const a = new ArchiveRepository(db, id(1));
const b = new ArchiveRepository(db, id(2));
const event: Omit<MedicalEvent, 'profileId'> = {
    id: id(3),
    kind: 'visit',
    title: 'Synthetic visit',
    status: 'completed',
    date: { precision: 'month', value: '2026-04' },
    plannedAt: null,
    actualStartAt: null,
    actualEndAt: null,
    timeZone: null,
    note: null,
    createdAt: now,
    updatedAt: now,
};

async function main() {
    try {
        await a.createProfile(null, now);
        await b.createProfile(null, now);
        await a.createEvent(event);
        await a.createEvent({ ...event, id: id(4), kind: 'laboratory' });
        await b.createEvent({ ...event, id: id(5) });

        await db.run('INSERT INTO file_blobs VALUES (?, ?, ?, ?, ?, ?, ?)', [
            id(6), id(1), 'a'.repeat(64), 'application/pdf', 100, 'b'.repeat(32), 1,
        ]);
        await db.run(
            `INSERT INTO documents
                (id, profile_id, original_blob_id, title, kind, date_precision, provenance, imported_at)
              VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
            [id(7), id(1), id(6), 'Synthetic PDF', 'report', 'unknown', 'imported_unverified', now],
        );

        await a.linkDocument(id(3), id(7));
        await a.linkDocument(id(3), id(7));
        await a.linkDocument(id(4), id(7));
        assert.deepEqual((await a.listEvents()).map((e) => e.documentCount), [1, 1]);
        assert.equal((await b.listEvents()).length, 1);
        assert.equal((await b.listEvents())[0].documentCount, 0);
        await assert.rejects(b.linkDocument(id(5), id(7)));

        await a.unlinkDocument(id(3), id(7));
        assert.equal((await a.listEvents()).find((e) => e.id === id(3))?.documentCount, 0);
        assert.equal((await a.listEvents()).find((e) => e.id === id(4))?.documentCount, 1);
        assert.equal((await db.first<{ count: number }>('SELECT count(*) AS count FROM documents'))?.count, 1);

        await assert.rejects(db.run('DELETE FROM file_blobs WHERE id = ?', [id(6)]));
        await assert.rejects(db.run('UPDATE file_blobs SET byte_size = 200 WHERE id = ?', [id(6)]));
        await assert.rejects(db.run('UPDATE documents SET original_blob_id = ? WHERE id = ?', [id(8), id(7)]));
        assert.deepEqual(await db.all('PRAGMA foreign_key_check'), []);

        console.log('Medical schema integration checks passed (synthetic in-memory SQLite).');
    } finally {
        await db.close();
    }
}

void main().catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
});
