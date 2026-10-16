import assert from 'node:assert/strict';
import { mkdtemp, readFile, readdir, rm, stat, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import test from 'node:test';

import { withIsolatedCatalogHome } from './modelCatalog.ts';

for (const fails of [false, true]) {
  test(`catalog isolates credentials from user config and cleans up on ${fails ? 'failure' : 'success'}`, async () => {
    const source = await mkdtemp(path.join(tmpdir(), 'getaway-catalog-test-'));
    let isolated = '';
    try {
      await writeFile(path.join(source, 'auth.json'), '{"test":"not-a-credential"}');
      await writeFile(path.join(source, 'config.toml'), 'model_catalog_json="broken.json"');
      const result = withIsolatedCatalogHome(path.join(source, 'auth.json'), async (home) => {
        isolated = home;
        assert.notEqual(home, source);
        assert.deepEqual(await readdir(home), ['auth.json']);
        assert.equal((await stat(home)).mode & 0o777, 0o700);
        assert.equal((await stat(path.join(home, 'auth.json'))).mode & 0o777, 0o600);
        assert.equal(await readFile(path.join(home, 'auth.json'), 'utf8'), '{"test":"not-a-credential"}');
        if (fails) throw new Error('catalog unavailable');
        return 'authenticated catalog';
      });
      if (fails) await assert.rejects(result, /catalog unavailable/);
      else assert.equal(await result, 'authenticated catalog');
      await assert.rejects(stat(isolated), { code: 'ENOENT' });
      assert.equal(await readFile(path.join(source, 'config.toml'), 'utf8'), 'model_catalog_json="broken.json"');
    } finally {
      await rm(source, { recursive: true, force: true });
    }
  });
}
