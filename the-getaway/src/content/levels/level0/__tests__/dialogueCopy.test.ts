import { LEVEL0_DIALOGUE_COPY, dialogueLine, type Level0DialogueLineId } from '../dialogueCopy';

const ids = Object.keys(LEVEL0_DIALOGUE_COPY) as Level0DialogueLineId[];
// Lines a character or the narrator says; George may quote numbers after a scene (GDR-DLG-004).
const spoken = ids.filter((id) => /\.(say|gesture|outcome|answer)/.test(id) && !id.startsWith('george.'));

describe('Level 0 dialogue copy (V4b)', () => {
  it('has English and Ukrainian for every line', () => {
    for (const id of ids) {
      const copy = LEVEL0_DIALOGUE_COPY[id];
      expect(copy.en.trim()).not.toBe('');
      expect(copy.uk.trim()).not.toBe('');
      if (id !== 'name.george') expect(copy.uk).not.toBe(copy.en);
    }
  });

  it('keeps rule numbers out of speech: no minutes, seconds or Paranoia', () => {
    for (const id of spoken) {
      for (const text of [LEVEL0_DIALOGUE_COPY[id].en, LEVEL0_DIALOGUE_COPY[id].uk]) {
        expect(`${id}: ${text}`).not.toMatch(/paranoia|параної|минут|minute|хвилин|second|секунд|\+\d/i);
      }
    }
  });

  it('quotes speech with English and Ukrainian quotation marks in step', () => {
    for (const id of ids) {
      const { en, uk } = LEVEL0_DIALOGUE_COPY[id];
      if (en.startsWith('“')) {
        expect(`${id}: ${en.endsWith('”')}`).toBe(`${id}: true`);
        expect(`${id}: ${uk.startsWith('«') && uk.endsWith('»')}`).toBe(`${id}: true`);
      }
    }
  });

  it('does not bring back the 2025 details', () => {
    for (const id of ids) {
      expect(LEVEL0_DIALOGUE_COPY[id].en).not.toMatch(/coyote|ration tin|barking|three skies|lenses/i);
    }
  });

  it('reads a line in the game language', () => {
    expect(dialogueLine('lira.answer.accept', false)).toBe('“I’ll bring them back.”');
    expect(dialogueLine('lira.answer.accept', true)).toBe('«Я їх поверну.»');
  });
});
