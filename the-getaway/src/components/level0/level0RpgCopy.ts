import { LEVEL0_COVER_CATALOG } from '../../game/level0/rpg/creation';
import type {
  Level0AbilityId,
  Level0GateId,
  Level0GateVerdict,
  Level0ParanoiaEvent,
  Level0ParanoiaTier,
  Level0ResearchOptionId,
} from '../../game/level0/rpg/types';

export interface Level0LocalizedCopy {
  en: string;
  uk: string;
}

export const localizeLevel0Copy = (
  copy: Level0LocalizedCopy,
  ukrainian: boolean
): string => ukrainian ? copy.uk : copy.en;

export const LEVEL0_ABILITY_COPY: Record<Level0AbilityId, {
  label: Level0LocalizedCopy;
  description: Level0LocalizedCopy;
}> = {
  'ability.read_people': {
    label: { en: 'Read People', uk: 'Читати людей' },
    description: {
      en: 'Recognize what another person is protecting or withholding.',
      uk: 'Розпізнавати, що інша людина захищає або приховує.',
    },
  },
  'ability.negotiate': {
    label: { en: 'Negotiate', uk: 'Домовлятися' },
    description: {
      en: 'Turn a credible conversation into a practical opening.',
      uk: 'Перетворювати правдоподібну розмову на практичну можливість.',
    },
  },
  'ability.blend_in': {
    label: { en: 'Blend In', uk: 'Зливатися з оточенням' },
    description: {
      en: 'Behave like you belong inside an authored public context.',
      uk: 'Поводитися доречно в конкретному публічному контексті.',
    },
  },
  'ability.steady_voice': {
    label: { en: 'Steady Voice', uk: 'Рівний голос' },
    description: {
      en: 'Keep a cover story coherent while scrutiny rises.',
      uk: 'Тримати легенду цілісною під зростаючою перевіркою.',
    },
  },
  'ability.spot_patterns': {
    label: { en: 'Spot Patterns', uk: 'Бачити закономірності' },
    description: {
      en: 'Recognize a meaningful connection across ordinary records.',
      uk: 'Розпізнавати важливий зв’язок між звичайними записами.',
    },
  },
  'ability.terminal_craft': {
    label: { en: 'Terminal Craft', uk: 'Робота з терміналами' },
    description: {
      en: 'Operate a connected terminal for its declared function.',
      uk: 'Керувати підключеним терміналом у межах його заявленої функції.',
    },
  },
  'ability.trace_discipline': {
    label: { en: 'Trace Discipline', uk: 'Дисципліна сліду' },
    description: {
      en: 'Use a system without creating avoidable evidence.',
      uk: 'Користуватися системою без зайвих доказів втручання.',
    },
  },
  'ability.slip_away': {
    label: { en: 'Slip Away', uk: 'Вислизнути' },
    description: {
      en: 'Break an interception through a prepared physical exit.',
      uk: 'Вийти з перехоплення через підготовлений фізичний шлях.',
    },
  },
  'ability.quiet_feet': {
    label: { en: 'Quiet Feet', uk: 'Тихий крок' },
    description: {
      en: 'Reach a valid hiding context without betraying the route.',
      uk: 'Дістатися до придатного укриття, не видавши маршрут.',
    },
  },
};

export const LEVEL0_PARANOIA_TIER_COPY: Record<Level0ParanoiaTier, Level0LocalizedCopy> = {
  calm: { en: 'Calm', uk: 'Спокій' },
  uneasy: { en: 'Uneasy', uk: 'Тривога' },
  shaken: { en: 'Shaken', uk: 'Похитнутий стан' },
  breaking: { en: 'Breaking', uk: 'На межі' },
  breakdown: { en: 'Breakdown', uk: 'Зрив' },
};

export const LEVEL0_GATE_LABELS: Record<Level0GateId, Level0LocalizedCopy> = {
  'gate.lira_read_stakes': { en: 'Read Lira’s stakes', uk: 'Зрозуміти ставки Ліри' },
  'gate.naila_opsec': { en: 'Read Naila’s warning', uk: 'Зрозуміти застереження Найли' },
  'gate.brant_credibility': { en: 'Establish credibility', uk: 'Підтвердити довіру' },
  'gate.public_blend': { en: 'Blend with public activity', uk: 'Злитися з публічним рухом' },
  'gate.camera_loop': { en: 'Loop the connected camera', uk: 'Зациклити підключену камеру' },
  'gate.camera_trace': { en: 'Camera trace outcome', uk: 'Наслідок трасування камери' },
  'gate.manifest_recognition': { en: 'Recognize the manifest', uk: 'Розпізнати маніфест' },
  'gate.intercept_social': { en: 'Talk through interception', uk: 'Вийти з перехоплення розмовою' },
  'gate.intercept_composure': { en: 'Hold the cover story', uk: 'Втримати легенду' },
  'gate.intercept_evasion': { en: 'Escape interception', uk: 'Вирватися з перехоплення' },
  'gate.pursuit_hide': { en: 'Hide during pursuit', uk: 'Сховатися під час переслідування' },
};

export const LEVEL0_RESEARCH_COPY: Record<Level0ResearchOptionId, {
  label: Level0LocalizedCopy;
  description: Level0LocalizedCopy;
}> = {
  'research.naila_camera_topology': {
    label: { en: 'Study Naila’s camera topology', uk: 'Вивчити топологію камер Найли' },
    description: {
      en: 'Consume the topology fact and spend twenty world minutes to learn Terminal Craft.',
      uk: 'Витратити факт про топологію та двадцять ігрових хвилин, щоб опанувати роботу з терміналами.',
    },
  },
  'research.brant_delivery_protocol': {
    label: { en: 'Rehearse Brant’s delivery protocol', uk: 'Відрепетирувати протокол доставки Бранта' },
    description: {
      en: 'Consume the protocol fact and spend fifteen world minutes to learn Steady Voice.',
      uk: 'Витратити факт про протокол та п’ятнадцять ігрових хвилин, щоб опанувати рівний голос.',
    },
  },
};

const FACT_COPY: Record<string, Level0LocalizedCopy> = {
  'fact.lira.public_entrance':{en:'Public delivery processing closes at 22:00',uk:'Публічний прийом доставок зачиняється о 22:00'},
  'fact.lira.curfew_service_side':{en:'The service side remains reachable after curfew',uk:'Сервісний бік доступний після комендантської години'},
  'fact.lira.midnight_deadline':{en:'Return the medicine and validate passage before midnight',uk:'Поверніть ліки та підтвердьте транзит до півночі'},
  'fact.brant.delivery_window':{en:'Brant confirmed the public delivery window before 22:00',uk:'Брант підтвердив прийом публічних доставок до 22:00'},
  'fact.transit.credential_issued':{en:'Lira issued an outbound credential',uk:'Ліра видала транзитний пропуск'},
  'fact.transit.validated':{en:'Outbound passage toward Miami is validated',uk:'Транзит у напрямку Маямі підтверджено'},
  'fact.lira.stakes':{en:'The clinic lost service access when its identity was revoked',uk:'Клініка втратила доступ до послуг після скасування її ідентичності'},
  'fact.lira.medkits_seized':{en:'Lira needs the confiscated clinic medkits',uk:'Лірі потрібні конфісковані аптечки для клініки'},
  'fact.lira.passage_bargain':{en:'Lira can issue passage toward Miami before midnight',uk:'Ліра може видати пропуск до Маямі до півночі'},
  'fact.brant.service_route':{en:'Brant identified the screened service bypass',uk:'Брант указав сервісний обхід за ширмою'},
  'fact.cache.cold_iron_copied':{en:'A copy of the Cold Iron shipping manifest',uk:'Копія вантажної накладної Cold Iron'},
  'fact.brant.delivery_protocol': {
    en: 'Brant’s delivery protocol',
    uk: 'Протокол доставки Бранта',
  },
  'fact.naila.camera_topology': {
    en: 'Naila’s camera topology',
    uk: 'Топологія камер Найли',
  },
  'fact.naila.connected_terminal': {
    en: 'Connected camera terminal',
    uk: 'Підключений термінал камер',
  },
  'fact.naila.cold_iron_pattern': {
    en: 'Cold Iron logistics pattern',
    uk: 'Логістичний патерн Cold Iron',
  },
  'fact.cache.manifest_present': {
    en: 'Manifest present at the cache',
    uk: 'Маніфест біля схованки',
  },
  'fact.cache.cold_iron_recognized': {
    en: 'Hidzu–Cold Iron link recognized',
    uk: 'Розпізнано зв’язок Hidzu–Cold Iron',
  },
};

const SOURCE_COPY: Record<string, Level0LocalizedCopy> = {
  'clock.curfew': { en: 'Curfew began while you were outside', uk: 'Комендантська почалася, коли ви були надворі' },
  'dialogue.lira':{en:'Lira’s briefing',uk:'Розмова з Лірою'},
  'dialogue.naila':{en:'Naila’s explanation',uk:'Пояснення Найли'},
  'dialogue.brant':{en:'Brant’s delivery protocol',uk:'Протокол доставок Бранта'},
  'terminal.cache_manifest':{en:'Service-locker manifest',uk:'Накладна біля сервісної шафи'},
  'terminal.outbound_transit':{en:'Outbound terminal',uk:'Транзитний термінал'},
  'contact.naila.pressure':{en:'Exposed contact with Naila',uk:'Незахищений контакт із Найлою'},
  'interception.failed_breakaway':{en:'HIDZU security blocked the repeated breakaway and confirmed custody',uk:'Охорона HIDZU заблокувала повторну втечу та підтвердила затримання'},
  'camera.feed_change':{en:'Detected logistics camera feed alteration',uk:'Виявлена зміна відеопотоку логістики'},
  'verification.incomplete':{en:'Pedestrian verification left incomplete',uk:'Незавершена пішохідна перевірка'},
  'camera.logistics.entry':{en:'Logistics entrance camera',uk:'Камера входу в логістику'},
  'camera.logistics.cache':{en:'Service locker camera',uk:'Камера сервісної шафи'},
  'needle':{en:'Needle verification',uk:'Перевірка Needle'},
  'security.human':{en:'HIDZU security sighting',uk:'Спостереження охорони HIDZU'},
  'interception.escape':{en:'Physical escape',uk:'Фізична втеча'},
  'safehouse.rest': { en: 'Safehouse recovery', uk: 'Відновлення в безпечному місці' },
  'clock.deadline': { en: 'Midnight deadline', uk: 'Опівнічний дедлайн' },
  'camera.identity_gate': { en: 'Identity-gate camera', uk: 'Камера перевірки особи' },
  'drone.verification': { en: 'Needle verification', uk: 'Перевірка Needle' },
  'interception.identity_gate': { en: 'Identity interception', uk: 'Перехоплення ідентифікації' },
  'grounding.transit-road-vending-coffee': {
    en: 'Vending-machine coffee on Transit Road',
    uk: 'Кава з автомата на Транзитній дорозі',
  },
  'grounding.market-ring-shrine': {
    en: 'Shrine at the Market Ring junction',
    uk: 'Святилище на розвилці Ринкового кільця',
  },
  'relief.difficult_escape': {
    en: 'Slipping a difficult surveillance escape',
    uk: 'Вислизання зі складного стеження',
  },
};

const humanizeStableId = (value: string): string => value
  .split('.')
  .filter(Boolean)
  .slice(-2)
  .join(' ')
  .replace(/[_-]+/g, ' ')
  .replace(/\b\w/g, (letter) => letter.toUpperCase());

export const describeLevel0Cover = (
  coverId: keyof typeof LEVEL0_COVER_CATALOG,
  ukrainian: boolean
): string => localizeLevel0Copy(LEVEL0_COVER_CATALOG[coverId].localizedName, ukrainian);

export const describeLevel0Ability = (
  abilityId: Level0AbilityId,
  ukrainian: boolean
): string => localizeLevel0Copy(LEVEL0_ABILITY_COPY[abilityId].label, ukrainian);

export const describeLevel0Fact = (factId: string, ukrainian: boolean): string =>
  FACT_COPY[factId]
    ? localizeLevel0Copy(FACT_COPY[factId], ukrainian)
    : humanizeStableId(factId);

export const describeLevel0Source = (sourceId: string, ukrainian: boolean): string =>
  SOURCE_COPY[sourceId]
    ? localizeLevel0Copy(SOURCE_COPY[sourceId], ukrainian)
    : humanizeStableId(sourceId);

export const describeLevel0ParanoiaEvent = (
  event: Level0ParanoiaEvent,
  ukrainian: boolean
): string => `${event.amount > 0
  ? ukrainian ? 'Параноя посилилася' : 'Paranoia intensified'
  : ukrainian ? 'Параноя послабилася' : 'Paranoia eased'} · ${describeLevel0Source(
  event.sourceId,
  ukrainian
)}`;

export const describeLevel0GateReason = (
  verdict: Level0GateVerdict,
  ukrainian: boolean
): string => {
  if (verdict.reasonId === 'gate.met.ability' && verdict.abilityId) {
    return ukrainian
      ? `Умова виконана: ${describeLevel0Ability(verdict.abilityId, true)}.`
      : `Met: ${describeLevel0Ability(verdict.abilityId, false)}.`;
  }
  if (verdict.reasonId === 'gate.met.fact' && verdict.factId) {
    return ukrainian
      ? `Умова виконана фактом: ${describeLevel0Fact(verdict.factId, true)}.`
      : `Met by fact: ${describeLevel0Fact(verdict.factId, false)}.`;
  }
  if (verdict.reasonId === 'gate.met.costed' && verdict.costedPathId) {
    const costs:Record<string,Level0LocalizedCopy>={
      'cost.listen_longer_5m':{en:'Listen longer: five world minutes.',uk:'Вислухати докладніше: п’ять ігрових хвилин.'},
      'cost.press_naila_paranoia':{en:'First conversation: 15 minutes. +5 Paranoia only under direct observation.',uk:'Перша розмова: 15 хвилин. +5 параної лише під прямим спостереженням.'},
      'cost.buy_time_10m':{en:'First conversation: 15 minutes. +5 Paranoia only under direct observation.',uk:'Перша розмова: 15 хвилин. +5 параної лише під прямим спостереженням.'},
      'cost.wait_busy_window_10m':{en:'Manual delivery review: ten world minutes.',uk:'Ручна перевірка доставки: десять ігрових хвилин.'},
      'cost.accept_trace_risk':{en:'The loop works but leaves a persistent trace and Suspicious.',uk:'Цикл працює, але залишає постійний слід і створює підозру.'},
      'cost.study_manifest_5m':{en:'Study the manifest: five world minutes. Copying is separate.',uk:'Вивчити накладну: п’ять ігрових хвилин. Копіювання окреме.'},
      'cost.use_avoidance_route':{en:'No camera access. Use the physical avoidance route.',uk:'Доступу до камер немає. Скористайтеся фізичним обходом.'},
      'cost.use_sibling_interception_path':{en:'Choose another supported response; this does not pass the selected check.',uk:'Оберіть іншу доступну відповідь; це не проходження обраної перевірки.'},
    };
    return costs[verdict.costedPathId]?localizeLevel0Copy(costs[verdict.costedPathId],ukrainian):ukrainian ? 'Умова виконана через заявлену ціну.' : 'Met by accepting the declared cost.';
  }
  if (verdict.reasonId.includes('ability_locked')) {
    return verdict.reasonId.endsWith('uneasy')
      ? ukrainian ? 'Не виконано: здатність заблокована рівнем «Тривога».' : 'Not met: ability locked at Uneasy.'
      : ukrainian ? 'Не виконано: здатність заблокована рівнем «Похитнутий стан».' : 'Not met: ability locked at Shaken.';
  }
  if (verdict.reasonId === 'gate.blocked.ability_missing') {
    return ukrainian ? 'Не виконано: потрібної здатності немає.' : 'Not met: required ability is not held.';
  }
  if (verdict.reasonId === 'gate.blocked.fact_missing') {
    return ukrainian ? 'Не виконано: потрібний факт невідомий.' : 'Not met: required fact is unknown.';
  }
  if (verdict.reasonId === 'gate.blocked.cost_not_accepted') {
    return ukrainian ? 'Не виконано: заявлену ціну не прийнято.' : 'Not met: declared cost was not accepted.';
  }
  return ukrainian ? 'Цей шлях зараз недоступний.' : 'This path is currently unavailable.';
};
