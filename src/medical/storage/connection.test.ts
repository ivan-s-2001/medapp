import { openProtectedConnection } from './connection';
import type { SqlConnection } from './connection';

const key = 'a'.repeat(64);

function fakeConnection(): SqlConnection {
    const db: SqlConnection = {
        exec: jest.fn(async () => undefined),
        first: jest.fn(async () => null) as SqlConnection['first'],
        all: jest.fn(async () => []) as SqlConnection['all'],
        run: jest.fn(async () => undefined),
        close: jest.fn(async () => undefined),
    };
    return db;
}

describe('protected database opening', () => {
    it('never opens a database without a valid key', async () => {
        const open = jest.fn(async () => fakeConnection());
        await expect(openProtectedConnection(open, { readKey: async () => null })).rejects.toThrow(
            'key-unavailable',
        );
        await expect(
            openProtectedConnection(open, { readKey: async () => "not a key'" }),
        ).rejects.toThrow('key-unavailable');
        expect(open).not.toHaveBeenCalled();
    });

    it('fails closed on plain SQLite before writing any pragma or schema', async () => {
        const db = fakeConnection();
        await expect(
            openProtectedConnection(async () => db, { readKey: async () => key }),
        ).rejects.toThrow('cipher-unavailable');
        expect(db.exec).not.toHaveBeenCalled();
        expect(db.close).toHaveBeenCalledTimes(1);
    });

    it('closes on a wrong key and does not expose the native error text', async () => {
        const db = fakeConnection();
        const first = jest.mocked(db.first);
        first.mockResolvedValueOnce({ cipher_version: 'test' });
        first.mockRejectedValueOnce(new Error('private native details'));
        await expect(
            openProtectedConnection(async () => db, { readKey: async () => key }),
        ).rejects.toThrow('open-failed');
        expect(db.exec).toHaveBeenCalledTimes(1);
        expect(db.close).toHaveBeenCalledTimes(1);
    });
});
