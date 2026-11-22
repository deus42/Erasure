import { access } from 'node:fs/promises';
import path from 'node:path';
import { parseArgs } from 'node:util';
import { LEVEL0_DIALOGUE_PORTRAITS } from '../src/game/level0/episode/dialogueGraph';
import { validateHidzuContacts } from './lib/hidzuContactValidator';

const { values } = parseArgs({ options: { 'app-root': { type: 'string' } } });
const appRoot = path.resolve(values['app-root'] ?? import.meta.dirname + '/..');
const errors = await validateHidzuContacts(appRoot);
for (const portrait of Object.values(LEVEL0_DIALOGUE_PORTRAITS)) {
  try {
    await access(path.join(appRoot, 'public', portrait));
  } catch {
    errors.push('Missing dialogue portrait ' + portrait);
  }
}
if (errors.length) {
  console.error(errors.join('\n'));
  process.exitCode = 1;
} else {
  console.log('[sprites] Verified HIDZU cast, contact atlas and dialogue portraits');
}
