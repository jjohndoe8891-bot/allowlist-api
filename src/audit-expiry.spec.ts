import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

it.each(['2000-01-01', '31-12-2025', 'never', '9999-02-30'])(
  'blocks an advisory whose exception expires %s',
  (expires) => {
    const cwd = mkdtempSync(join(tmpdir(), 'audit-'));
    try {
      const exception = { id: '1', path: 'example', reason: 'test', expires };
      writeFileSync(
        join(cwd, 'dependency-audit-exceptions.json'),
        JSON.stringify([exception]),
      );
      const advisory = { id: 1, severity: 'high', module_name: 'example' };
      const reports = [
        {
          type: 'auditAdvisory',
          data: { advisory, resolution: { path: 'example' } },
        },
        {
          type: 'auditSummary',
          data: { vulnerabilities: { high: 1 } },
        },
      ];
      const yarn = join(cwd, 'yarn.cjs');
      writeFileSync(
        yarn,
        `for (const r of ${JSON.stringify(reports)}) console.log(JSON.stringify(r));`,
      );
      const result = spawnSync(
        process.execPath,
        [resolve('scripts/audit-dependencies.cjs'), 'all'],
        { cwd, env: { npm_execpath: yarn }, encoding: 'utf8' },
      );
      expect(result.stdout + result.stderr).toContain('BLOCK');
      expect(result.status).toBe(1);
    } finally {
      rmSync(cwd, { recursive: true, force: true });
    }
  },
);
