// Every test that needs no browser, a few at a time. node tools/test.mjs [word] runs only those whose command contains the word.
import { spawn } from 'child_process';
import { readdirSync } from 'fs';
import os from 'os';
import path from 'path';
import { fileURLToPath } from 'url';
import { ORDER, SPAS } from '../src/level.js';
const root = fileURLToPath(new URL('..', import.meta.url)),
  only = process.argv[2] || '';
const jobs = [
  'rules',
  'review',
  'saves',
  'staff',
  'hooks',
  'shed',
  'playtest',
  'keepup',
  'demo-check',
  'attract-days',
  'practice 20 7',
  'practice 20 40',
  // one for each plan, found by itself: tools/plans/<name>.mjs
  ...readdirSync(path.join(root, 'tools/plans'))
    .filter(f => f.endsWith('.mjs'))
    .map(f => `plans/${f.replace('.mjs', '')}`),
  // three days say enough where a plan is far ahead; the Rooftop is close to its mark, and only a full count is fair there
  ...SPAS.map(g => `plans ${g} quick${g === 'rooftop' ? ' 33' : ''}`),
  ...ORDER.filter(g => !SPAS.includes(g)).map(g => `games/${g}`),
  ...SPAS.flatMap(g => [`gardens ${g}`, `fuzz 5 0 ${g}`, `bumps ${g}`, `tryouts ${g} 20`, `helper ${g} 3`]),
].filter(j => j.includes(only));
let next = 0;
const failed = [];
const run = job =>
  new Promise(done => {
    const [name, ...args] = job.split(' '),
      t = Date.now();
    let out = '';
    const p = spawn(process.execPath, [path.join('tools', name + '.mjs'), ...args], { cwd: root });
    p.stdout.on('data', d => {
      out += d;
    });
    p.stderr.on('data', d => {
      out += d;
    });
    p.on('close', code => {
      const bad = code !== 0 || /^FAIL/m.test(out);
      console.log(`${bad ? 'FAIL' : 'ok  '} ${job} (${((Date.now() - t) / 1000).toFixed(0)}s)`);
      if (bad) {
        failed.push(job);
        console.log(out.split('\n').slice(-25).join('\n'));
      }
      done();
    });
  });
await Promise.all(
  Array.from({ length: Math.max(2, os.availableParallelism()) }, async () => {
    while (next < jobs.length) await run(jobs[next++]);
  }),
);
console.log(
  failed.length ? `${failed.length} of ${jobs.length} failed: ${failed.join(', ')}` : `All ${jobs.length} passed`,
);
process.exit(failed.length ? 1 : 0);
