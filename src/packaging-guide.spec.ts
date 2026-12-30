import { readFileSync } from 'node:fs';

it.each(['.github/workflows/build.yml', 'AGENTS.md', 'README.md'])(
  'orders the package prerequisites in %s',
  (file) => {
    const guide = readFileSync(file, 'utf8');
    const steps = [
      'yarn build',
      'yarn sentry:sourcemaps:inject',
      'yarn lambda:package',
      'yarn lambda:package:verify',
    ];
    let previous = -1;
    for (const step of steps) {
      const position = guide.indexOf(step, previous + 1);
      expect(position).toBeGreaterThan(previous);
      previous = position;
    }
  },
);
