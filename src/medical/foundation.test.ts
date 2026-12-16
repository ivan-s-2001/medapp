import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const root = process.cwd();
const src = join(root, 'src');

describe('medical-only application boundary', () => {
    it('contains exactly the four medical tabs and their layout', () => {
        expect(readdirSync(join(src, 'routes', '(tabs)')).sort()).toEqual([
            '_layout.tsx',
            'calendar.tsx',
            'index.tsx',
            'records.tsx',
            'treatment.tsx',
        ]);
    });

    it('does not expose the original workout, exercise, sync or analytics source', () => {
        const obsolete = [
            'src/routes/workout',
            'src/routes/exercises',
            'src/screens/workouts',
            'src/screens/exercises',
            'src/db/schema/workout.ts',
            'src/sync',
            'src/analytics',
            'src/api',
            'modules/watch-connectivity',
            'targets/watch',
            'drizzle/migrations.js',
        ];
        for (const path of obsolete) {
            expect(existsSync(join(root, path))).toBe(false);
        }
    });

    it('does not initialize the legacy remote or fitness providers at startup', () => {
        const layout = readFileSync(join(src, 'routes', '_layout.tsx'), 'utf8');
        expect(layout).not.toMatch(
            /Sentry|SyncProvider|AnalyticsProvider|HealthImporter|RunningWorkoutProvider/,
        );
        const config = readFileSync(join(root, 'app.config.js'), 'utf8');
        expect(config).toContain('updates: { enabled: false }');
        expect(config).not.toMatch(/u\.expo\.dev|skulpt\.app|@sentry\/react-native\/expo/);
    });
});
