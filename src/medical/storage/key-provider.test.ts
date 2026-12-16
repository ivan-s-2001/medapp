import { MedicalKeyProvider } from './key-provider';
import type { DatabasePresence, KeyVault } from './key-provider';

function fixture(key: string | null, presence: DatabasePresence) {
    let saved = key;
    const vault: KeyVault = {
        read: jest.fn(async () => saved),
        writeNew: jest.fn(async (value: string) => {
            if (saved !== null) throw new Error('existing key');
            saved = value;
        }),
        randomBytes: jest.fn(async () => new Uint8Array(32).fill(17)),
    };
    return { vault, provider: new MedicalKeyProvider(vault, async () => presence) };
}

describe('medical key provisioning', () => {
    it('coalesces concurrent initializations and verifies the stored key', async () => {
        const { provider, vault } = fixture(null, 'absent');
        await Promise.all([provider.initialize(), provider.initialize()]);
        expect(vault.writeNew).toHaveBeenCalledTimes(1);
        expect(await provider.readKey()).toBe('11'.repeat(32));
    });

    it.each(['present', 'unknown'] as const)('never replaces a missing key: %s', async (state) => {
        const { provider, vault } = fixture(null, state);
        await expect(provider.initialize()).rejects.toThrow('recovery-required');
        expect(vault.randomBytes).not.toHaveBeenCalled();
        expect(vault.writeNew).not.toHaveBeenCalled();
    });

    it('does not replace an invalid existing vault entry', async () => {
        const { provider, vault } = fixture('invalid', 'absent');
        await expect(provider.initialize()).rejects.toThrow('recovery-required');
        expect(vault.writeNew).not.toHaveBeenCalled();
    });

    it('retains the existing key', async () => {
        const { provider, vault } = fixture('ab'.repeat(32), 'present');
        await provider.initialize();
        expect(vault.writeNew).not.toHaveBeenCalled();
    });
});
