import { currentStep, describeLevel0ActionCost } from '../currentStep';
import { createHidzuOperation } from '../hidzuOperation';
import { createTestLevel0RunState } from '../../testing/createTestLevel0RunState';
import { createWorldClockState } from '../../runtime/worldClock';
import type { Level0RunState } from '../../runtime/types';

const at = (hhmm: string): number => {
  const [hours, minutes] = hhmm.split(':').map(Number);
  return hours * 60 + minutes;
};

interface Setup {
  time?: string;
  accepted?: boolean;
  courier?: boolean;
  naila?: boolean;
  departed?: boolean;
  medkits?: boolean;
  returned?: boolean;
  validated?: boolean;
}

const runWith = (setup: Setup): Level0RunState => {
  const run = createTestLevel0RunState('current-step');
  run.worldClock = createWorldClockState(at(setup.time ?? '19:00'));
  const episode = createHidzuOperation();
  episode.operation!.accepted = setup.accepted ?? false;
  episode.operation!.departed = setup.departed ?? false;
  episode.operation!.medkits = setup.medkits ?? false;
  run.hidzuEpisode = episode;
  if (setup.courier) {
    run.facts.known['fact.brant.delivery_protocol'] = { factId: 'fact.brant.delivery_protocol', acquisitionIds: ['dialogue.brant'] };
  }
  if (setup.naila) {
    run.facts.known['fact.naila.camera_topology'] = { factId: 'fact.naila.camera_topology', acquisitionIds: ['dialogue.naila'] };
  }
  run.completion.medkitsReturned = setup.returned ?? false;
  run.completion.transitValidated = setup.validated ?? false;
  return run;
};

describe('currentStep (V2b, GDR-UI-010)', () => {
  it.each<[string, Setup, number, string, string, string, string, string[]]>([
    ['not accepted', {}, 1,
      'Meet Lira at the crossing', 'Зустріньте Ліру біля переходу',
      'She waits by the lamp at the crossing. Walk close and press E.', 'Вона чекає біля ліхтаря на переході. Підійдіть і натисніть E.',
      ['lira']],
    ['accepted, no contact, before 21:30', { accepted: true, time: '21:29' }, 2,
      'Find a way in: Brant or Naila', 'Знайдіть шлях: Брант або Найла',
      'Brant knows the deliveries. Naila knows the cameras.', 'Брант знає доставки. Найла знає камери.',
      ['brant', 'naila']],
    ['accepted, no contact, 21:30-22:00', { accepted: true, time: '21:30' }, 2,
      'Talk to Naila before she leaves at 22:00', 'Поговоріть із Найлою до 22:00',
      'She knows their cameras. Without her there is no way in tonight.', 'Вона знає їхні камери. Без неї сьогодні шляху всередину немає.',
      ['naila']],
    ['accepted, no contact, from 22:00', { accepted: true, time: '22:00' }, 2,
      'No way in tonight', 'Сьогодні шляху всередину немає',
      'Neither contact is left. The route closes at midnight.', 'Жодного контакту не лишилося. Маршрут закриється опівночі.',
      []],
    ['a contact passed, not departed', { accepted: true, naila: true, time: '22:30' }, 3,
      'Depart from the safehouse', 'Вирушайте зі сховку',
      'Rest or research first, or leave now. Departure is your restart point.', 'Спершу відпочиньте чи дослідіть — або йдіть одразу. Вихід — ваша точка перезапуску.',
      ['safehouse']],
    ['departed, courier, before 22:00', { accepted: true, courier: true, departed: true, time: '21:10' }, 3,
      'Pass the gate check before 22:00', 'Пройдіть перевірку на посту до 22:00',
      "Use Brant's delivery protocol at the gate.", 'Скористайтеся протоколом доставки Бранта на посту.',
      ['gate']],
    ['departed, Naila, from 22:00', { accepted: true, naila: true, departed: true, time: '22:10' }, 3,
      'Get in through the service side', 'Пройдіть зі службового боку',
      "Naila's camera map shows the gap behind the screen.", 'Схема камер Найли показує щілину за екраном.',
      ['hidzu']],
    ['departed, only Naila, before 22:00', { accepted: true, naila: true, departed: true, time: '21:45' }, 3,
      'Wait for curfew, then use the service side', 'Дочекайтеся комендантської, потім — службовий бік',
      'The service door opens at 22:00.', 'Службові двері відкриються о 22:00.',
      []],
    ['departed, only courier, from 22:00', { accepted: true, courier: true, departed: true, time: '22:05' }, 3,
      'The gate is closed. No way in tonight', 'Пост зачинено. Сьогодні шляху немає',
      'Public processing ended at 22:00.', 'Публічна перевірка скінчилася о 22:00.',
      []],
    ['case carried, not returned', { accepted: true, naila: true, departed: true, medkits: true, time: '22:40' }, 4,
      'Bring the case to Lira', 'Віднесіть кейс Лірі',
      'Stay out of sight on the way back.', 'Тримайтеся поза увагою дорогою назад.',
      ['lira']],
    ['returned, not validated', { accepted: true, naila: true, departed: true, medkits: true, returned: true, time: '23:10' }, 5,
      'Validate the route before midnight', 'Підтвердьте маршрут до півночі',
      'At the safehouse terminal.', 'На терміналі в сховку.',
      ['safehouse']],
  ])('%s', (_label, setup, number, titleEn, titleUk, hintEn, hintUk, targets) => {
    const run = runWith(setup);
    expect(currentStep(run, false)).toEqual({ number, title: titleEn, hint: hintEn, targets });
    expect(currentStep(run, true)).toEqual({ number, title: titleUk, hint: hintUk, targets });
  });

  it('with both contacts uses the courier row before 22:00 and the Naila row from 22:00', () => {
    const before = runWith({ accepted: true, courier: true, naila: true, departed: true, time: '21:59' });
    const after = runWith({ accepted: true, courier: true, naila: true, departed: true, time: '22:00' });
    expect(currentStep(before, false).title).toBe('Pass the gate check before 22:00');
    expect(currentStep(after, false).title).toBe('Get in through the service side');
  });

  it('keeps the operation completion line once the route is validated', () => {
    const run = runWith({ accepted: true, naila: true, departed: true, medkits: true, returned: true, validated: true, time: '23:20' });
    expect(currentStep(run, false)).toEqual({
      number: 5,
      title: 'Passage secured · Tokyo operation complete',
      hint: '',
      targets: [],
    });
  });

  it('treats a run without an operation as step 1', () => {
    const run = createTestLevel0RunState('no-operation');
    expect(currentStep(run, false).number).toBe(1);
  });
});

describe('describeLevel0ActionCost (F0 §6)', () => {
  it.each([
    ['21:10', 30, '30 min → 21:40', '30 хв → 21:40'],
    ['21:42', 15, '15 min → 21:57 · 3 min before curfew', '15 хв → 21:57 · 3 хв до комендантської'],
    ['21:40', 30, '30 min → 22:10 · after curfew starts', '30 хв → 22:10 · після початку комендантської'],
    ['20:40', 5, '5 min → 20:45 · 15 min before deliveries', '5 хв → 20:45 · 15 хв до доставок'],
    ['23:00', 10, '10 min → 23:10', '10 хв → 23:10'],
    ['23:20', 30, '30 min → 23:50 · after the last train starts', '30 хв → 23:50 · після початку останнього потяга'],
    ['23:40', 30, '30 min → 24:00 · after reconciliation starts', '30 хв → 24:00 · після початку звірки'],
  ])('at %s, %i minutes', (time, cost, english, ukrainian) => {
    expect(describeLevel0ActionCost(at(time), cost, false)).toBe(english);
    expect(describeLevel0ActionCost(at(time), cost, true)).toBe(ukrainian);
  });
});
