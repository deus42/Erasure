import { episodeProgress, EPISODE_EXTRACTION_SECONDS, type EpisodeChoice, type HidzuEpisodeState } from './hidzuEpisode';

export interface EpisodeDialogue {
  speaker: string;
  title: string;
  lines: string[];
  choices: { id: EpisodeChoice; label: string }[];
}

/** Authored choices share effects across locales; no role, stat or permission unlocks. */
export function getEpisodeDialogue(state: HidzuEpisodeState, uk: boolean): EpisodeDialogue | null {
  const progress = episodeProgress(state);
  const node = progress.conversation;
  if (!node) return null;
  const text = (en: string, ua: string): string => uk ? ua : en;
  const leave = { id: 'leave' as const, label: text('“That’s all. Thank you.”', '«Це все. Дякую.»') };
  if (node === 'worker' || node === 'route' || node === 'patrol') return {
    speaker: text('Frontage worker · time paused', 'Робітник · час зупинено'),
    title: node === 'worker'
      ? text('“You won’t get through the front tonight.”', '«Сьогодні через головний вхід не пройдеш.»')
      : node === 'route'
        ? text('“The service wall ends before the crossing.”', '«Сервісна огорожа закінчується перед переходом.»')
        : text('“Watch which way he’s facing.”', '«Стеж, куди він дивиться.»'),
    lines: [node === 'worker'
      ? text('“The guard checks everyone at the barrier. What do you need?”', '«Біля шлагбаума охоронець перевіряє кожного. Що тобі потрібно?»')
      : node === 'route'
        ? text('“Go around the near end of the wall on your right. Follow its far side toward HIDZU, then turn left into the service yard. The locker is against the east building, beyond the barrier.”', '«Обійди ближній край огорожі праворуч. Іди за нею до HIDZU, а тоді поверни ліворуч у сервісне подвір’я. Шафа стоїть біля східного будинку, за шлагбаумом.»')
        : text('“He walks between the barrier and the back of the yard. Let him pass the locker and turn away. That latch takes a few seconds. If he notices you, back out of the yard and break his view behind the wall.”', '«Він ходить від шлагбаума вглиб подвір’я. Дочекайся, поки пройде повз шафу й відвернеться. Засувка відкривається не одразу. Якщо помітить — виходь із подвір’я і сховайся за огорожею.»')],
    choices: [
      ...(node === 'route' ? [] : [{id: 'route' as const, label: text('“Is there another way into the yard?”', '«Є інший шлях у подвір’я?»')}]),
      ...(node === 'patrol' ? [] : [{id: 'patrol' as const, label: text('“When does the patrol leave the locker clear?”', '«Коли патруль відходить від шафи?»')}]), leave,
    ],
  };
  if (node === 'gate' || node === 'gate_policy') return {
    speaker: text('HIDZU security · time paused', 'Охорона HIDZU · час зупинено'),
    title: text('“Staff only. Stay outside the barrier.”', '«Лише для персоналу. Залишайтеся за шлагбаумом.»'),
    lines: [node === 'gate'
      ? text('“Show your authorization or step away.”', '«Покажіть дозвіл або відійдіть.»')
      : text('“No public access tonight. You have no authorization. The service yard is restricted too.”', '«Сьогодні публічного доступу немає. У вас немає дозволу. Сервісне подвір’я теж закрите.»')],
    choices: [...(node === 'gate' ? [{id: 'gate_policy' as const, label: text('“Is there a public entrance?”', '«Є вхід для відвідувачів?»')}] : []), {id:'leave',label:text('“Understood. I’m leaving.”','«Зрозуміло. Я йду.»')}],
  };
  if (node === 'cache') return {
    speaker: text('Service locker · time paused', 'Сервісна шафа · час зупинено'),
    title: text('The medkit case is behind a stiff latch.', 'Ящик з аптечками за тугою засувкою.'),
    lines: [text(`Opening it takes ${EPISODE_EXTRACTION_SECONDS} seconds. The patrol will keep moving. Stay here until the case is out. Press E or move to stop; the case stays inside and elapsed time is not refunded.`, `Відкривання триває ${EPISODE_EXTRACTION_SECONDS} секунд. Патруль продовжить рух. Залишайтеся тут, поки не дістанете ящик. E або рух перериває дію: ящик залишиться всередині, витрачений час не повернеться.`)],
    choices: [{id:'extract',label:text('Open the locker · 6 seconds','Відкрити шафу · 6 секунд')},{id:'leave',label:text('Wait for another moment','Дочекатися іншого моменту')}],
  };
  if (node === 'exit') return {
    speaker: text('South crossing · time paused', 'Південний перехід · час зупинено'),
    title: text('You brought the case out of HIDZU.', 'Ви винесли ящик із HIDZU.'),
    lines: [text('The guard has lost interest. Secure the recovered medkits here to finish this episode.', 'Охорона більше не стежить за вами. Залиште врятовані аптечки тут, щоб завершити епізод.')],
    choices: [{id:'finish',label:text('Secure the case and finish','Залишити ящик і завершити')},{id:'leave',label:text('Stay on the street','Залишитися на вулиці')}],
  };
  if (!progress.historyRecorded) return {
    speaker: text('HIDZU · episode complete', 'HIDZU · епізод завершено'),
    title: text('Medkits recovered.', 'Аптечки врятовано.'),
    lines: [text('The case is secure at the crossing. This attempt began in an earlier save; detailed choices and detection history were not recorded.', 'Ящик у безпеці біля переходу. Цю спробу почато в попередній версії збереження; подробиці виборів та уваги охорони тоді ще не записувалися.')],
    choices: [{id:'leave',label:text('Back to the street','Повернутися на вулицю')}],
  };
  const seconds = Math.floor(state.elapsed);
  return {
    speaker: text('HIDZU · episode complete', 'HIDZU · епізод завершено'),
    title: text('Medkits recovered.', 'Аптечки врятовано.'),
    lines: [
      text('You entered the restricted yard and brought the case back to the crossing.', 'Ви проникли в закрите подвір’я та повернули ящик до переходу.'),
      progress.wasDetected
        ? text('Security noticed you. You broke contact and returned with no active attention.', 'Охорона вас помічала. Ви позбулися уваги й повернулися без переслідування.')
        : text('You recovered the case without being noticed.', 'Ви забрали ящик непоміченими.'),
      text(`Worker: ${progress.routeKnown ? 'service route learned' : 'route not discussed'}; ${progress.patrolKnown ? 'patrol timing learned' : 'patrol not discussed'}.`, `Робітник: ${progress.routeKnown ? 'обхід розвідали' : 'про обхід не питали'}; ${progress.patrolKnown ? 'патруль обговорили' : 'про патруль не питали'}.`),
      text(`Checkpoint: ${state.gateChecked ? 'entry refused' : 'bypassed without speaking'}.`, `КПП: ${state.gateChecked ? 'отримали відмову у вході' : 'обійшли без розмови'}.`),
      text(`Attempt ${progress.attempt} · ${Math.floor(seconds/60)}:${String(seconds%60).padStart(2,'0')} on the street · interrupted extractions: ${progress.interruptions}.`, `Спроба ${progress.attempt} · ${Math.floor(seconds/60)}:${String(seconds%60).padStart(2,'0')} на вулиці · перерваних відкривань: ${progress.interruptions}.`),
    ],
    choices: [{id:'leave',label:text('Back to the street','Повернутися на вулицю')}],
  };
}
