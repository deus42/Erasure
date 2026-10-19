import {
  crossedSince,
  LEVEL0_EVENING_STAGES,
  LEVEL0_GEORGE_CURFEW_WHILE_BUSY,
  LEVEL0_PA_SCHEDULE,
  LEVEL0_STAGE_MOMENTS,
  resolveLevel0StageCopy,
  type Level0EveningContext,
} from '../streetMoments';

const at = (hhmm: string): number => {
  const [hours, minutes] = hhmm.split(':').map(Number);
  return hours * 60 + minutes;
};

const fresh: Level0EveningContext = { courierPassed: false, nailaPassed: false, insideSafehouse: false };
const nailaDone: Level0EveningContext = { courierPassed: false, nailaPassed: true, insideSafehouse: false };

describe('Block 1 evening stages (F0 §4–§6)', () => {
  it('splits the 330-minute evening into four stages of 150, 60, 90 and 30 minutes', () => {
    expect(LEVEL0_EVENING_STAGES.map((stage) => stage.endMinute - stage.startMinute))
      .toEqual([150, 60, 90, 30]);
    expect(LEVEL0_EVENING_STAGES[0].startMinute).toBe(at('18:30'));
    expect(LEVEL0_EVENING_STAGES[3].endMinute).toBe(at('24:00'));
  });

  it('schedules ten PA announcements and three stage moments', () => {
    expect(LEVEL0_PA_SCHEDULE.map((entry) => entry.minute)).toEqual(
      ['20:30', '20:50', '21:00', '21:30', '21:50', '22:00', '23:00', '23:20', '23:30', '23:50'].map(at)
    );
    expect(LEVEL0_STAGE_MOMENTS.map((moment) => moment.minute)).toEqual(['21:00', '22:00', '23:30'].map(at));
  });

  it('jump 18:30 → 21:49 crosses the 21:00 moment and announces only 21:30', () => {
    const result = crossedSince(at('18:30'), at('21:49'), fresh);
    expect(result.moments.map((moment) => moment.id)).toEqual(['stage.2100']);
    expect(result.pa?.minute).toBe(at('21:30'));
    expect(result.george?.minute).toBe(at('21:30'));
    expect(resolveLevel0StageCopy(result.george!.text, false))
      .toBe('Brant just took his last delivery out. If we needed him, that was him leaving.');
    expect(result.moments[0].chips.map((chip) => resolveLevel0StageCopy(chip.text, false))).toEqual([
      'Gate accepts deliveries until 22:00',
      "Needs Brant's protocol",
      'Brant leaves at 21:30',
    ]);
  });

  it('rest 21:45 → 22:15 shows the curfew moment, the 22:00 PA and the busy George line', () => {
    const result = crossedSince(at('21:45'), at('22:15'), { ...nailaDone, insideSafehouse: true });
    expect(result.moments.map((moment) => moment.id)).toEqual(['stage.2200']);
    expect(result.pa?.minute).toBe(at('22:00'));
    expect(result.george?.text).toEqual(LEVEL0_GEORGE_CURFEW_WHILE_BUSY);
    const chips = result.moments[0].chips.map((chip) => resolveLevel0StageCopy(chip.text, false));
    expect(chips).toContain('Service door opens');
    expect(chips).not.toContain('Outside now: +5 Paranoia');
    expect(chips).not.toContain('Service door opens · needs Naila');
  });

  it('tick 21:49 → 21:50 announces the curfew warning without a moment', () => {
    const result = crossedSince(at('21:49'), at('21:50'), fresh);
    expect(result.moments).toEqual([]);
    expect(result.pa?.en).toBe(
      'Curfew begins in 10 minutes. Please complete your journey. Thank you for being verifiable.'
    );
    expect(resolveLevel0StageCopy(result.george!.text, true))
      .toBe('Ні Бранта, ні Найли. Без когось із них сьогодні всередину не потрапимо.');
    expect(resolveLevel0StageCopy(crossedSince(at('21:49'), at('21:50'), nailaDone).george!.text, false))
      .toBe('Ten minutes to curfew. The café is stacking chairs.');
  });

  it('jump 23:25 → 23:45 shows the last-train moment and the 23:30 PA, no George line', () => {
    const result = crossedSince(at('23:25'), at('23:45'), fresh);
    expect(result.moments.map((moment) => moment.id)).toEqual(['stage.2330']);
    expect(result.pa?.minute).toBe(at('23:30'));
    expect(result.george).toBeNull();
  });

  it('a natural tick across 22:00 keeps the ordinary 22:00 line and the +5 chip outside', () => {
    const result = crossedSince(at('22:00') - 0.25, at('22:00') + 0.25, fresh);
    expect(result.moments.map((moment) => moment.id)).toEqual(['stage.2200']);
    expect(resolveLevel0StageCopy(result.george!.text, false))
      .toBe("We're outside after curfew. That's +5, and the drone is up.");
    expect(result.moments[0].chips.map((chip) => chip.tone)).toEqual(['plain', 'plain', 'plain', 'red', 'blue']);
  });

  it('a 22:00 crossing inside the safehouse without an action jump has no George line', () => {
    const result = crossedSince(at('22:00') - 0.25, at('22:00') + 0.25, { ...fresh, insideSafehouse: true });
    expect(result.george).toBeNull();
  });

  it('plays moments in order when one jump crosses several boundaries', () => {
    const result = crossedSince(at('20:55'), at('23:35'), fresh);
    expect(result.moments.map((moment) => moment.id)).toEqual(['stage.2100', 'stage.2200', 'stage.2330']);
    expect(result.pa?.minute).toBe(at('23:30'));
  });

  it('drops a PA that is older than a later boundary crossed in the same jump', () => {
    const result = crossedSince(at('23:55'), at('24:00'), fresh);
    expect(result.pa).toBeNull();
  });

  it('returns nothing when time did not move forward', () => {
    expect(crossedSince(at('21:00'), at('21:00'), fresh)).toEqual({ moments: [], pa: null, george: null });
    expect(crossedSince(at('22:10'), at('21:40'), fresh)).toEqual({ moments: [], pa: null, george: null });
  });
});
