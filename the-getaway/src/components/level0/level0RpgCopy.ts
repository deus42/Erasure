import { LEVEL0_DIALOGUE_COPY } from '../../content/levels/level0/dialogueCopy';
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
    label: { en: "Read People", uk: "Читати людей" },
    description: { en: "Pick up on what someone is holding back or trying to keep safe.", uk: "Ти помічаєш, про що людина мовчить і що намагається вберегти." },
  },
  'ability.negotiate': {
    label: { en: "Negotiate", uk: "Домовлятися" },
    description: { en: "Give someone a reason to let you through that they can live with later.", uk: "Ти даєш людині причину тебе пропустити, з якою вона потім зможе жити." },
  },
  'ability.blend_in': {
    label: { en: "Blend In", uk: "Не вирізнятися" },
    description: { en: "Join a queue or a crowd and face the way it faces until you’re part of it.", uk: "Ти приєднуєшся до черги чи натовпу й дивишся туди, куди дивляться всі, доки не станеш їхньою частиною." },
  },
  'ability.steady_voice': {
    label: { en: "Steady Voice", uk: "Рівний голос" },
    description: { en: "Say someone else’s name like it’s the one you’ve answered to your whole life.", uk: "Ти називаєш чуже ім’я так, ніби все життя на нього озиваєшся." },
  },
  'ability.spot_patterns': {
    label: { en: "Spot Patterns", uk: "Бачити закономірності" },
    description: { en: "Notice when two ordinary records keep turning up together.", uk: "Ти помічаєш, коли два звичайні записи раз у раз трапляються поруч." },
  },
  'ability.terminal_craft': {
    label: { en: "Terminal Craft", uk: "Знатися на терміналах" },
    description: { en: "Know what a connected terminal is wired to do and how to make it do it.", uk: "Ти знаєш, на що здатен під’єднаний термінал і як змусити його це зробити." },
  },
  'ability.trace_discipline': {
    label: { en: "Trace Discipline", uk: "Не лишати слідів" },
    description: { en: "Leave as little as you can for whoever reads the logs in the morning.", uk: "Ти лишаєш якомога менше тому, хто вранці читатиме журнали." },
  },
  'ability.slip_away': {
    label: { en: "Slip Away", uk: "Вислизати" },
    description: { en: "Use the way out you spotted before security stopped you.", uk: "Ти йдеш тим виходом, який примітив ще до того, як тебе зупинила охорона." },
  },
  'ability.quiet_feet': {
    label: { en: "Quiet Feet", uk: "Тихі кроки" },
    description: { en: "Reach cover without giving away which way you went.", uk: "Ти дістаєшся укриття, не виказавши, в який бік пішов." },
  },
};

export const LEVEL0_PARANOIA_TIER_COPY: Record<Level0ParanoiaTier, Level0LocalizedCopy> = {
  calm: { en: "Calm", uk: "Спокій" },
  tense: { en: "Tense", uk: "Напруга" },
  on_edge: { en: "On edge", uk: "На межі" },
  breakdown: { en: "Breakdown", uk: "Зрив" },
};

export const LEVEL0_GATE_LABELS: Record<Level0GateId, Level0LocalizedCopy> = {
  'gate.lira_read_stakes': { en: "Read what Lira is up against", uk: "Зрозумій, що в Ліри на кону" },
  'gate.naila_opsec': { en: "Catch what Naila is warning you about", uk: "Улови, від чого застерігає Найла" },
  'gate.brant_credibility': { en: "Give Ban a reason to trust you", uk: "Дай Банові причину тобі довіряти" },
  'gate.public_blend': { en: "Fit in with the people around you", uk: "Стань своїм серед людей довкола" },
  'gate.camera_loop': { en: "Put the connected camera on a loop", uk: "Зацикли під’єднану камеру" },
  'gate.camera_trace': { en: "Check what the loop leaves on file", uk: "Перевір, що петля лишає в журналі" },
  'gate.manifest_recognition': { en: "Recognize the Cold Iron manifest", uk: "Упізнай маніфест Cold Iron" },
  'gate.intercept_social': { en: "Talk your way past security", uk: "Відбалакайся від охорони" },
  'gate.intercept_composure': { en: "Keep your story straight", uk: "Тримайся своєї версії" },
  'gate.intercept_evasion': { en: "Break away from security", uk: "Вирвися від охорони" },
  'gate.pursuit_hide': { en: "Get to cover while they’re looking", uk: "Дістанься укриття, поки вони шукають" },
};

export const LEVEL0_RESEARCH_COPY: Record<Level0ResearchOptionId, {
  label: Level0LocalizedCopy;
  description: Level0LocalizedCopy;
}> = {
  'research.naila_camera_topology': {
    label: { en: "Study Naila’s camera map", uk: "Вивчи Найлину карту камер" },
    description: { en: "Work through Naila’s notes on what the cameras are wired to. Teaches Terminal Craft.", uk: "Розбери нотатки Найли про те, до чого під’єднано камери. Навчає здібності «Знатися на терміналах»." },
  },
  'research.brant_delivery_protocol': {
    label: { en: "Practice Ban’s gate routine", uk: "Відпрацюй, як Бан проходить браму" },
    description: { en: "Rehearse Ban’s delivery protocol until it sounds like your own. Teaches Steady Voice.", uk: "Повторюй Банів протокол доставки, доки не зазвучить як твій власний. Навчає здібності «Рівний голос»." },
  },
};

const FACT_COPY: Record<string, Level0LocalizedCopy> = {
  'fact.lira.public_entrance': { en: "The public delivery gate shuts at 22:00", uk: "Загальна брама доставки зачиняється о 22:00" },
  'fact.lira.curfew_service_side': { en: "You can still reach the service side after curfew", uk: "До службового боку можна дістатися й після комендантської" },
  'fact.lira.midnight_deadline': { en: "Get the insulin back to Lira and reconcile Lot 041 before midnight", uk: "Поверни інсулін Лірі та звір партію 041 до півночі" },
  'fact.brant.delivery_window': { en: "Ban confirmed deliveries go through the public gate until 22:00", uk: "Бан підтвердив: доставки йдуть через загальну браму до 22:00" },
  'fact.transit.credential_issued': { en: "Clinic receipt from Lira for Lot 041, with the seal intact", uk: "Квитанція клініки від Ліри на партію 041, пломба ціла" },
  'fact.transit.validated': { en: "Lot 041 was certified destroyed. Lira’s clinic receipt says it was delivered. The discrepancy is on file.", uk: "Партію 041 засвідчено як знищену. Квитанція Ліриної клініки каже, що її доставлено. Розбіжність зафіксовано." },
  'fact.lira.stakes': { en: "HIDZU crossed Lira’s clinic off the recipients list", uk: "У HIDZU викреслили Лірину клініку зі списку отримувачів" },
  'fact.lira.medkits_seized': { en: "HIDZU has the clinic’s insulin in the Lot 041 cooler", uk: "HIDZU тримає інсулін клініки в холодильнику партії 041" },
  'fact.lira.passage_bargain': { en: "Eleven people at Lira’s clinic need the insulin tonight", uk: "Одинадцятьом людям із Ліриної клініки інсулін потрібен цієї ночі" },
  'fact.brant.service_route': { en: "Ban showed the way around the screen on the service side", uk: "Бан показав, як обійти ширму зі службового боку" },
  'fact.cache.cold_iron_copied': { en: "Copy of the Cold Iron shipping manifest", uk: "Копія вантажного маніфесту Cold Iron" },
  'fact.brant.delivery_protocol': { en: "Ban’s routine at the delivery gate", uk: "Як Бан проходить браму доставки" },
  'fact.naila.camera_topology': { en: "Naila’s map of the cameras", uk: "Найлина карта камер" },
  'fact.naila.connected_terminal': { en: "Terminal wired to the camera feed", uk: "Термінал, під’єднаний до каналу камер" },
  'fact.naila.cold_iron_pattern': { en: "Pattern in the way Cold Iron shipments move", uk: "Закономірність у тому, як рухаються вантажі Cold Iron" },
  'fact.cache.manifest_present': { en: "Shipping manifest at the warehouse desk", uk: "Вантажний маніфест на складському столі" },
  'fact.cache.cold_iron_recognized': { en: "The manifest ties HIDZU to Cold Iron", uk: "Маніфест пов’язує HIDZU з Cold Iron" },
};

const SOURCE_COPY: Record<string, Level0LocalizedCopy> = {
  'clock.curfew': { en: "Outside when curfew began", uk: "Був надворі, коли почалася комендантська" },
  'dialogue.lira': { en: "What Lira told you at the crossing", uk: "Що сказала тобі Ліра біля переходу" },
  'dialogue.naila': { en: "What Naila told you about the cameras", uk: "Що Найла розповіла тобі про камери" },
  'dialogue.brant': { en: "Ban’s account of the delivery check", uk: "Що Бан розповів про перевірку доставок" },
  'terminal.cache_manifest': { en: "Manifest at the warehouse desk", uk: "Маніфест на складському столі" },
  'terminal.outbound_transit': { en: "Terminal at the safehouse", uk: "Термінал у сховку" },
  'contact.naila.pressure': { en: "Someone saw you talking to Naila", uk: "Хтось бачив твою розмову з Найлою" },
  'interception.failed_breakaway': { en: "HIDZU blocked another breakaway and took you into custody", uk: "Охорона HIDZU перекрила ще одну втечу й узяла тебе під варту" },
  'camera.feed_change': { en: "Change detected in the logistics feed", uk: "У логістичному каналі помічено зміну" },
  'camera.loop': { en: "Loop on the logistics feed", uk: "Петля в логістичному каналі" },
  'camera.wiped': { en: "Log wiped on the logistics camera", uk: "Журнал логістичної камери стерто" },
  'verification.incomplete': { en: "Pedestrian check ended before clearance", uk: "Перевірка пішохода урвалася до допуску" },
  'camera.logistics.entry': { en: "Camera at the logistics entrance", uk: "Камера на логістичному вході" },
  'camera.logistics.cache': { en: "Camera over the Lot 041 cooler", uk: "Камера над холодильником партії 041" },
  'needle': { en: "Needle’s ID check", uk: "Перевірка особи від Needle" },
  'security.human': { en: "Seen by a HIDZU guard", uk: "Потрапив на очі охоронцеві HIDZU" },
  'interception.escape': { en: "Broke away on foot", uk: "Утік на своїх двох" },
  'safehouse.rest': { en: "Rest at the safehouse", uk: "Перепочинок у сховку" },
  'clock.deadline': { en: "Ledger closes at midnight", uk: "Відомість закривається опівночі" },
  'camera.identity_gate': { en: "Camera at the ID checkpoint", uk: "Камера на пункті перевірки особи" },
  'drone.verification': { en: "Needle’s ID check", uk: "Перевірка особи від Needle" },
  'interception.identity_gate': { en: "Stopped at the ID checkpoint", uk: "Зупинили на пункті перевірки особи" },
  'grounding.transit-road-vending-coffee': { en: "Coffee from the machine on Transit Road", uk: "Кава з автомата на Транзитній дорозі" },
  'grounding.cafe-terrace-pause': LEVEL0_DIALOGUE_COPY['terrace.source'],
  'grounding.market-ring-shrine': { en: "The shrine where Market Ring meets the crossing", uk: "Святилище там, де Ринкове кільце виходить до переходу" },
  'relief.difficult_escape': { en: "Lost the search after a close escape", uk: "Ледве втік і збив пошук зі сліду" },
};

const humanizeStableId = (value: string): string => value
  .split('.')
  .filter(Boolean)
  .slice(-2)
  .join(' ')
  .replace(/[_-]+/g, ' ')
  .replace(/\b\w/g, (letter) => letter.toUpperCase());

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
  ? ukrainian ? "Параноя зросла" : "Paranoia rose"
  : ukrainian ? "Параноя відпустила" : "Paranoia eased"} · ${describeLevel0Source(
  event.sourceId,
  ukrainian
)}`;

export const describeLevel0GateReason = (
  verdict: Level0GateVerdict,
  ukrainian: boolean
): string => {
  if (verdict.reasonId === 'gate.met.ability' && verdict.abilityId) {
    return ukrainian
      ? `Спрацювала здібність · ${describeLevel0Ability(verdict.abilityId, true)}`
      : `Ability used · ${describeLevel0Ability(verdict.abilityId, false)}`;
  }
  if (verdict.reasonId === 'gate.met.fact' && verdict.factId) {
    return ukrainian
      ? `Знадобився факт · ${describeLevel0Fact(verdict.factId, true)}`
      : `Fact used · ${describeLevel0Fact(verdict.factId, false)}`;
  }
  if (verdict.reasonId === 'gate.met.costed' && verdict.costedPathId) {
    const costs: Record<string, Level0LocalizedCopy> = {
      'cost.listen_longer_5m': { en: "Hear them out. Costs five minutes.", uk: "Вислухай до кінця. Це забере п’ять хвилин." },
      'cost.press_naila_paranoia': { en: "First conversation takes 15 minutes. +5 Paranoia only if you’re seen directly.", uk: "Перша розмова забирає 15 хвилин. +5 Параної, лише якщо тебе бачать напряму." },
      'cost.buy_time_10m': { en: "First conversation takes 15 minutes. +5 Paranoia only if you’re seen directly.", uk: "Перша розмова забирає 15 хвилин. +5 Параної, лише якщо тебе бачать напряму." },
      'cost.wait_busy_window_10m': { en: "Allow ten minutes for staff to review the delivery.", uk: "Заклади десять хвилин на те, щоб персонал перевірив доставку." },
      'cost.accept_trace_risk': { en: "The loop runs, leaves a lasting camera trace, and puts you at Suspicious.", uk: "Петля спрацює, лишить на камері стійкий слід і переведе тебе в «Підозру»." },
      'cost.study_manifest_5m': { en: "Reading the manifest takes five minutes. Copying it is a separate step.", uk: "Читання маніфесту забере п’ять хвилин. Копіювання йде окремим кроком." },
      'cost.use_avoidance_route': { en: "Camera access is closed. Take the route that stays out of view.", uk: "Доступ до камери закрито. Іди тим шляхом, де тебе не видно." },
      'cost.use_sibling_interception_path': { en: "Choose another response. This check stays unmet.", uk: "Обери іншу відповідь. Ця перевірка лишається непройденою." },
    };
    return costs[verdict.costedPathId]
      ? localizeLevel0Copy(costs[verdict.costedPathId], ukrainian)
      : ukrainian ? "Перевірку пройдено. Вказану ціну сплачено." : "Check passed. You paid the listed cost.";
  }
  if (verdict.reasonId === 'gate.blocked.ability_locked.tense') {
    return ukrainian
      ? "Ця здібність блокується, щойно дійдеш до «Напруги»."
      : "This ability locks once you reach Tense.";
  }
  if (verdict.reasonId === 'gate.blocked.ability_missing') {
    return ukrainian
      ? "Тобі бракує здібності для цієї перевірки."
      : "You don’t have the ability this check needs.";
  }
  if (verdict.reasonId === 'gate.blocked.fact_missing') {
    return ukrainian
      ? "Тобі бракує факту для цієї перевірки."
      : "You’re missing the fact this check needs.";
  }
  if (verdict.reasonId === 'gate.blocked.cost_not_accepted') {
    return ukrainian
      ? "Для цієї перевірки треба погодитися на вказану ціну."
      : "This check needs you to accept the listed cost.";
  }
  return ukrainian
    ? "Поки що цей варіант закритий."
    : "This option is closed for now.";
};
