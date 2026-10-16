import { getEpisodeDialogue } from '../hidzuEpisodeDialogue';
import { createHidzuEpisode, episodeProgress, type EpisodeConversation } from '../hidzuEpisode';

const atNode = (conversation: EpisodeConversation) => {
  const state = createHidzuEpisode();
  return {...state, progress: {...episodeProgress(state), conversation}};
};

describe('HIDZU authored conversations and factual outcome', () => {
  it('offers the same actions in both locales, with no empty content', () => {
    const nodes: EpisodeConversation[] = ['worker','route','patrol','gate','gate_policy','cache','exit','debrief'];
    for (const node of nodes) {
      const en = getEpisodeDialogue(atNode(node), false)!;
      const uk = getEpisodeDialogue(atNode(node), true)!;
      expect(en.choices.map(choice => choice.id)).toEqual(uk.choices.map(choice => choice.id));
      expect(en.title).not.toBe(uk.title);
      expect(en.lines.every(Boolean)).toBe(true);
      expect(uk.lines.every(Boolean)).toBe(true);
      expect(en.choices.some(choice => choice.id === 'leave')).toBe(true);
    }
    expect(getEpisodeDialogue(createHidzuEpisode(), false)).toBeNull();
  });
  it('does not invent an unobserved run for older saves', () => {
    const state=atNode('debrief');state.progress.historyRecorded=false;
    const lines=getEpisodeDialogue(state,false)!.lines.join(' ');
    expect(lines).toContain('not recorded');expect(lines).not.toContain('without being noticed');
  });
  it('reports actions actually taken without crediting unasked questions', () => {
    const state = atNode('debrief');
    const quiet = getEpisodeDialogue(state, false)!.lines.join(' ');
    expect(quiet).toContain('without being noticed');
    expect(quiet).toContain('route not discussed');
    expect(quiet).toContain('bypassed without speaking');
    state.elapsed = 125; state.gateChecked = true;
    state.progress = {...state.progress, wasDetected:true, recoveries:2, routeKnown:true, patrolKnown:true, interruptions:1, attempt:3};
    for (const uk of [false,true]) {
      const report = getEpisodeDialogue(state, uk)!.lines.join(' ');
      expect(report).toContain('2:05');
      expect(report).toContain('3');
    }
    const report = getEpisodeDialogue(state, false)!.lines.join(' ');
    expect(report).toContain('Security noticed you');
    expect(report).toContain('entry refused');
    expect(report).toContain('interrupted extractions: 1');
  });
});
