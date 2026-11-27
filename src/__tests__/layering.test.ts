import { describe, expect, it } from 'vitest';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

const root = join(import.meta.dirname, '..');
function files(dir: string): string[] {
  return readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    return statSync(p).isDirectory() ? files(p) : /\.(ts|tsx)$/.test(f) ? [p] : [];
  });
}

describe('architecture', () => {
  it('visualization layer (src/dash) never imports the simulation', () => {
    const offenders = files(join(root, 'dash')).filter((f) => /from '(\.\.\/)+(sim\/|store\/sim)/.test(readFileSync(f, 'utf8')));
    expect(offenders).toEqual([]);
  });
  it('data contract (src/data) has no dependency on sim or UI', () => {
    const offenders = files(join(root, 'data')).filter((f) => /from '\.\.\/(sim|dash|store|app|settings)/.test(readFileSync(f, 'utf8')));
    expect(offenders).toEqual([]);
  });
});
