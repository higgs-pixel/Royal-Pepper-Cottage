// Small JSON-file store. Writes are queued and atomic, so a crash can't leave half a file.
import fs from 'node:fs/promises';
import path from 'node:path';
export function createStore(file, initial) {
  let data, queue = Promise.resolve();
  return {
    async load() {
      await fs.mkdir(path.dirname(file), { recursive: true });
      try { data = { ...initial, ...JSON.parse(await fs.readFile(file, 'utf8')) }; }
      catch (e) { if (e.code !== 'ENOENT') throw e; data = structuredClone(initial); }
      return data;
    },
    get: () => data,
    // change(d) edits the data and may return a value; edits run one at a time
    update(change) {
      const run = queue.then(async () => {
        const next = structuredClone(data), out = change(next);
        await fs.writeFile(file + '.tmp', JSON.stringify(next, null, 2));
        await fs.rename(file + '.tmp', file);
        data = next; return out;
      });
      queue = run.catch(() => {}); return run;
    },
  };
}
