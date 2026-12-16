import type { SqlConnection } from './connection';

export type SessionState = 'locked' | 'opening' | 'unlocked' | 'closing' | 'failed';

/**
 * Single owner for an authenticated database session. All jobs are serialized.
 * Lock revokes new jobs immediately, drains an already running job and closes
 * the handle. Callers must never retain repositories or the connection.
 */
export class MedicalSession {
    private connection: SqlConnection | null = null;
    private generation = 0;
    private queue: Promise<void> = Promise.resolve();
    private currentState: SessionState = 'locked';

    constructor(private readonly open: () => Promise<SqlConnection>) {}

    get state(): SessionState {
        return this.currentState;
    }

    private enqueue<T>(job: () => Promise<T>): Promise<T> {
        const result = this.queue.then(job);
        this.queue = result.then(
            () => undefined,
            () => undefined,
        );
        return result;
    }

    unlock(authenticate: () => Promise<boolean>): Promise<void> {
        if (this.currentState !== 'locked') return Promise.reject(new Error('session-busy'));
        const generation = ++this.generation;
        this.currentState = 'opening';
        return this.enqueue(async () => {
            try {
                if (generation !== this.generation || !(await authenticate())) {
                    throw new Error('unlock-cancelled');
                }
                if (generation !== this.generation) throw new Error('unlock-cancelled');
                this.connection = await this.open();
                if (generation !== this.generation) throw new Error('unlock-cancelled');
                this.currentState = 'unlocked';
            } catch {
                if (this.connection) {
                    try {
                        await this.connection.close();
                        this.connection = null;
                    } catch {
                        this.currentState = 'failed';
                        throw new Error('session-close-failed');
                    }
                }
                if (generation === this.generation) this.currentState = 'locked';
                throw new Error('unlock-failed');
            }
        });
    }

    use<T>(job: (connection: SqlConnection) => Promise<T>): Promise<T> {
        const generation = this.generation;
        if (this.currentState !== 'unlocked') return Promise.reject(new Error('session-locked'));
        return this.enqueue(async () => {
            if (
                generation !== this.generation ||
                this.currentState !== 'unlocked' ||
                !this.connection
            ) {
                throw new Error('session-locked');
            }
            const result = await job(this.connection);
            if (generation !== this.generation) throw new Error('session-locked');
            return result;
        });
    }

    lock(): Promise<void> {
        ++this.generation;
        this.currentState = 'closing';
        return this.enqueue(async () => {
            try {
                if (this.connection) {
                    await this.connection.close();
                    this.connection = null;
                }
                this.currentState = 'locked';
            } catch {
                this.currentState = 'failed';
                throw new Error('session-close-failed');
            }
        });
    }
}
