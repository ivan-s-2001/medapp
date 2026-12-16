import { MedicalSession } from './session';
import type { SqlConnection } from './connection';

function fixture() {
    const db: SqlConnection = {
        exec: jest.fn(async () => undefined),
        first: jest.fn(async () => null) as SqlConnection['first'],
        all: jest.fn(async () => []) as SqlConnection['all'],
        run: jest.fn(async () => undefined),
        close: jest.fn(async () => undefined),
    };
    const open = jest.fn(async () => db);
    return { db, open, session: new MedicalSession(open) };
}

describe('medical session', () => {
    it('requires authentication and closes on lock', async () => {
        const { session, open, db } = fixture();
        await expect(session.unlock(async () => false)).rejects.toThrow('unlock-failed');
        expect(open).not.toHaveBeenCalled();
        await session.unlock(async () => true);
        expect(await session.use(async () => 42)).toBe(42);
        await session.lock();
        expect(db.close).toHaveBeenCalledTimes(1);
        await expect(session.use(async () => 42)).rejects.toThrow('session-locked');
    });

    it('revokes an opening session before authentication finishes', async () => {
        const { session, open } = fixture();
        const opening = session.unlock(async () => true);
        const closing = session.lock();
        await expect(opening).rejects.toThrow('unlock-failed');
        await closing;
        expect(open).not.toHaveBeenCalled();
        expect(session.state).toBe('locked');
    });

    it('invalidates results and queued jobs when locking', async () => {
        const { session, db } = fixture();
        await session.unlock(async () => true);
        let release!: () => void;
        const barrier = new Promise<void>((resolve) => {
            release = resolve;
        });
        const running = session.use(async () => {
            await barrier;
            return 'synthetic';
        });
        await Promise.resolve();
        const queued = jest.fn(async () => 'queued');
        const next = session.use(queued);
        const closing = session.lock();
        release();
        await expect(running).rejects.toThrow('session-locked');
        await expect(next).rejects.toThrow('session-locked');
        await closing;
        expect(queued).not.toHaveBeenCalled();
        expect(db.close).toHaveBeenCalledTimes(1);
    });
});
