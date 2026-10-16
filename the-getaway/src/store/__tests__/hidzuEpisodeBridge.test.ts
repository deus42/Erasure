import reducer, { initializeLevel0Run, setHidzuEpisodeState, acquireLevel0Pause, advanceLevel0Clock } from '../level0RuntimeSlice';
import { createHidzuEpisode, episodeProgress } from '../../game/level0/episode/hidzuEpisode';

describe('HIDZU simulation bridge', () => {
  it('owns dialogue pause without releasing another surface and uses actual visibility', () => {
    let state = reducer(undefined, initializeLevel0Run({sessionId:'hidzu-dialogue',coverId:'cover.neighbor'}));
    const episode = createHidzuEpisode();
    episode.progress = {...episodeProgress(episode),conversation:'worker',directlyObserved:false};
    episode.feedback = 'episode.seen'; // An old line is not live perception.
    state = reducer(state, acquireLevel0Pause('observation'));
    state = reducer(state, setHidzuEpisodeState(episode));
    expect(state.run?.worldClock.pauseOwners).toEqual(expect.arrayContaining(['observation','dialogue']));
    expect(state.run?.surveillance.directlyObserved).toBe(false);
    const paused = state.run?.worldClock.currentMinute;
    state = reducer(state, advanceLevel0Clock({realDeltaMilliseconds:1000}));
    expect(state.run?.worldClock.currentMinute).toBe(paused);
    state = reducer(state, setHidzuEpisodeState({...episode,progress:{...episode.progress,conversation:null,directlyObserved:true}}));
    expect(state.run?.worldClock.pauseOwners).toEqual(['observation']);
    expect(state.run?.surveillance.directlyObserved).toBe(true);
  });
});
