/*
 * Block 1, V4b (GDR-DLG-004): every line of the Level 0 conversations, in the
 * voice Deus accepted on 2026-10-21 (docs/specs/block-1/V4-dialogue.md, V4b §6–7).
 * Lines have stable IDs so the dialogue code today and the V4c graph later read
 * the same text. Rule numbers live on chips and costs, never in speech.
 */
export interface Level0DialogueLine {
  en: string;
  uk: string;
}

const line = (en: string, uk: string): Level0DialogueLine => ({ en, uk });

export const LEVEL0_DIALOGUE_COPY = {
  // Names and object plates.
  'name.lira': line('Lira', 'Ліра'),
  'name.naila': line('Naila', 'Найла'),
  'name.brant': line('Ban', 'Бан'),
  'name.gate': line('HIDZU delivery check', 'Пост доставок HIDZU'),
  'name.interception': line('HIDZU security', 'Охорона HIDZU'),
  'name.george': line('George', 'George'),
  'plate.locker': line('HIDZU · Service locker', 'HIDZU · Сервісна шафа'),
  'plate.manifest': line('Logistics manifest', 'Логістична накладна'),
  'plate.camera': line('Logistics feed terminal', 'Термінал камер логістики'),
  'plate.coffee': line('Vending machine', 'Автомат'),
  'plate.shrine': line('Street shrine', 'Вуличне святилище'),
  'plate.blend': line('Transit shelter', 'Зупинка'),
  'plate.departure': line('Departure', 'Вихід'),
  'plate.dossier': line('Dossier · known facts', 'Досьє · відомі факти'),
  'plate.feed': line('Civic feed', 'Міська стрічка'),

  // Lira — first meeting.
  'lira.first.gesture': line(
    'She folds a pharmacy receipt into a paper crane and leaves it on the railing for the rain.',
    'Вона складає аптечний чек у паперового журавлика й лишає його на поруччі для дощу.'
  ),
  'lira.first.say': line(
    '“They took the clinic’s medicine and gave us a receipt. HIDZU calls that compliance.”',
    '«Вони забрали ліки клініки й дали нам чек. HIDZU називає це дотриманням правил.»'
  ),
  'lira.answer.stakes.read': line('“Why can’t the clinic just appeal?”', '«Чому клініка просто не оскаржить?»'),
  'lira.answer.stakes.ask': line('“Tell me what happened.”', '«Розкажи, що сталося.»'),
  'lira.answer.accept': line('“I’ll bring them back.”', '«Я їх поверну.»'),
  'lira.answer.leave': line('“Not tonight.”', '«Не сьогодні.»'),
  'lira.stakes.say': line(
    '“An appeal needs a recognized clinic. We stopped being recognized on Tuesday. The patients didn’t get the memo.”',
    '«Для оскарження потрібна визнана клініка. Нас перестали визнавати у вівторок. Пацієнтам про це не сказали.»'
  ),
  'lira.stakes.outcome': line(
    'She isn’t asking for herself. She is asking for her patients.',
    'Вона просить не для себе. Вона просить для своїх пацієнтів.'
  ),
  'lira.accept.say.1': line(
    '“The medkits are in a service locker behind the delivery checkpoint. The gate takes couriers between nine and ten, if they carry Ban’s slip. After ten there’s the service side, if you know where the fence forgets it’s a fence.”',
    '«Аптечки в сервісній шафі за пунктом перевірки доставок. Пост пропускає кур’єрів з дев’ятої до десятої — якщо в них накладна Бана. Після десятої лишається сервісний бік — якщо знаєш, де паркан забуває, що він паркан.»'
  ),
  'lira.accept.say.2': line(
    '“Ban knows the slips. Naila knows the cameras. You need one of them. I’m not sending you in blind.”',
    '«Бан знає накладні. Найла знає камери. Тобі потрібен хтось із них. Я не пошлю тебе наосліп.»'
  ),
  'lira.accept.say.3': line(
    '“Bring the case to me and you get a seat on the cargo route to Miami. Cargo doesn’t get asked questions. Validate it before midnight, while the route still believes in you.”',
    '«Принеси ящик мені — і матимеш місце на вантажному маршруті до Маямі. Вантаж ніхто не розпитує. Підтверди пропуск до півночі, поки маршрут ще в тебе вірить.»'
  ),
  'lira.accept.outcome': line(
    'Lira nods once, the way people sign forms they intend to keep.',
    'Ліра коротко киває — так підписують папери, які збираються дотримати.'
  ),
  'lira.leave.say': line('“The rain can wait. The patients can’t.”', '«Дощ може чекати. Пацієнти — ні.»'),

  // Lira — return visit, handoff, after.
  'lira.return.gesture': line(
    'The paper crane is still on the railing. It has gone soft at the edges.',
    'Журавлик досі на поруччі. Краї вже розмокли.'
  ),
  'lira.return.say': line(
    '“The locker is still behind the checkpoint. Midnight is still at midnight.”',
    '«Шафа досі за пунктом перевірки. Північ досі опівночі.»'
  ),
  'lira.answer.onway': line('“On my way.”', '«Уже йду.»'),
  'lira.handoff.gesture': line(
    'She counts the medkits twice, the way you count stairs in the dark.',
    'Вона двічі перераховує аптечки — так рахують сходинки в темряві.'
  ),
  'lira.handoff.say': line(
    '“Eleven people get their medicine tonight. HIDZU will call it a discrepancy.”',
    '«Одинадцятеро людей отримають ліки сьогодні. HIDZU назве це розбіжністю.»'
  ),
  'lira.answer.handoff': line('“They’re yours.”', '«Вони твої.»'),
  'lira.answer.nothere': line('“Not here.”', '«Не тут.»'),
  'lira.after.say': line(
    '“Here’s your credential. Validate it at your terminal before midnight. After that the route forgets you were ever cargo.”',
    '«Ось твій пропуск. Підтверди його у своєму терміналі до півночі. Після цього маршрут забуде, що ти взагалі був вантажем.»'
  ),
  // Lira's second line at the handoff, by how the evening went (V5 §4, GDR-MIS-014).
  'lira.debrief.clean': line(
    '“All of them. And nobody saw you. That’s the nicest thing I can say about anyone tonight.”',
    '«Усі. І тебе ніхто не бачив. Це найкраще, що я сьогодні можу про когось сказати.»'
  ),
  'lira.debrief.chase': line(
    '“You brought them back. You also brought half of HIDZU’s attention. Don’t bring it here twice.”',
    '«Ти їх приніс. А ще приніс половину уваги HIDZU. Не приводь її сюди вдруге.»'
  ),
  'lira.debrief.coldiron': line(
    '“Medicine is why I sent you. This might be why they wanted us quiet. Keep it somewhere that isn’t you.”',
    '«Я послала тебе по ліки. А це, можливо, причина, чому вони хотіли нашого мовчання. Тримай це десь, але не при собі.»'
  ),

  // Naila.
  'naila.first.gesture': line(
    'She reads the timetable on the bus shelter the way other people read faces.',
    'Вона читає розклад на зупинці так, як інші читають обличчя.'
  ),
  'naila.first.say': line(
    '“I used to keep their cameras awake. Now I’m one of the things they look past.”',
    '«Колись я стежила, щоб їхні камери не спали. Тепер я одна з тих речей, повз які вони дивляться.»'
  ),
  'naila.answer.consult': line('“What do I need to know?”', '«Що мені треба знати?»'),
  'naila.answer.leave': line('“Another time.”', '«Іншим разом.»'),
  'naila.consult.say.1': line(
    '“Their cameras don’t look for faces. They look for people who look like they’re thinking. The logistics cameras share one feed terminal by the service wall. Take my map home, learn it, and you can loop them once.”',
    '«Їхні камери не шукають облич. Вони шукають людей, які мають вигляд, ніби про щось думають. Камери логістики сидять на одному терміналі біля сервісної стіни. Візьми мою схему додому, вивчи — і зможеш один раз їх зациклити.»'
  ),
  'naila.consult.say.2': line(
    '“After ten the near end of the service screen opens. Go around it, keep to the sheltered side, then the east building. Let the patrol turn away before you touch the latch.”',
    '«Після десятої ближній край сервісної огорожі відчиняється. Обійди його, тримайся укритого боку, потім східної будівлі. Дай патрулю відвернутися, перш ніж торкатися засувки.»'
  ),
  'naila.consult.say.3': line(
    '“There’s a manifest beside the locker. If it says accelerators and verifier modules for Cold Iron, it isn’t medicine. Reading is free. Copying costs nerve.”',
    '«Біля шафи лежить накладна. Якщо там прискорювачі й модулі верифікаторів для Cold Iron — це не ліки. Прочитати нічого не коштує. Скопіювати — коштує нервів.»'
  ),
  'naila.consult.outcome': line(
    'She folds the map into a square small enough to forget.',
    'Вона складає схему в квадратик, достатньо малий, щоб про нього забути.'
  ),
  'naila.return.say': line('“The cameras haven’t changed their minds.”', '«Камери своєї думки не змінили.»'),
  'naila.answer.thanks': line('“Thanks.”', '«Дякую.»'),
  'naila.closed.say': line('“Curfew. I’m a person they count now. Go.”', '«Комендантська. Тепер мене рахують. Іди.»'),

  // Ban, the courier (internal IDs keep `brant`, GDR-SET-010).
  'brant.first.gesture': line(
    'He leans on a hand truck stacked with boxes marked FRAGILE in three languages, none of them his.',
    'Він спирається на візок із коробками, на яких «КРИХКЕ» написано трьома мовами, і жодна з них не його.'
  ),
  'brant.first.say': line(
    '“You look like someone who needs a delivery to exist.”',
    '«Ти схожий на людину, якій треба, щоб якась доставка існувала.»'
  ),
  'brant.answer.consult': line('“How does a delivery get in?”', '«Як доставка потрапляє всередину?»'),
  'brant.answer.leave': line('“Not now.”', '«Не зараз.»'),
  'brant.consult.say.1': line(
    '“Between nine and ten they let in anything with a slip. After ten they don’t let in the rain.”',
    '«З дев’ятої до десятої пропускають усе, що має накладну. Після десятої не пускають навіть дощ.»'
  ),
  'brant.consult.say.2': line(
    '“Say you’re collecting a held delivery. Then wait in the lane like you’ve done it a hundred times. Bored people get waved through.”',
    '«Скажи, що забираєш затриману доставку. Потім чекай у смузі так, ніби робиш це всоте. Знудьгованих пропускають.»'
  ),
  'brant.consult.say.3': line(
    '“That gets you into the yard. It doesn’t get you the medicine. Nobody signs for that.”',
    '«Так ти потрапиш у двір. Ліків тобі так ніхто не видасть. За таке ніхто не розписується.»'
  ),
  'brant.consult.outcome': line(
    'He tears a slip off his pad and hands it over like a train ticket.',
    'Він відриває накладну з блокнота й простягає її, як квиток на потяг.'
  ),
  'brant.return.say': line(
    '“Slip’s good until ten. After that it’s just paper.”',
    '«Накладна дійсна до десятої. Потім це просто папір.»'
  ),
  'brant.answer.gotit': line('“Got it.”', '«Зрозумів.»'),
  'brant.closed.say': line('“Last load’s out. So am I.”', '«Останню доставку вивезено. Я теж іду.»'),

  // Delivery gate.
  'gate.gesture': line(
    'His tablet says HAVE A VERIFIED EVENING. He has read it aloud eleven times tonight.',
    'На його планшеті написано «ГАРНОГО ПЕРЕВІРЕНОГО ВЕЧОРА». Сьогодні він прочитав це вголос одинадцять разів.'
  ),
  'gate.early.say': line(
    '“Pedestrian lane. Don’t stop. Stopping looks like thinking. Deliveries from nine.”',
    '«Пішохідна смуга. Не зупиняйтеся. Зупинка схожа на роздуми. Доставки — з дев’ятої.»'
  ),
  'gate.answer.moveon': line('“Moving on.”', '«Іду далі.»'),
  'gate.open.say': line('“Slip.”', '«Накладна.»'),
  'gate.answer.enter': line('“Held delivery, for collection.”', '«Затримана доставка, на видачу.»'),
  'gate.answer.wrong': line('“Wrong gate.”', '«Не той пост.»'),
  'gate.enter.outcome': line(
    'He reads your slip the way people read the weather. The barrier lifts with a small sigh.',
    'Він читає накладну так, як читають прогноз погоди. Шлагбаум піднімається з тихим зітханням.'
  ),
  'gate.closed.say': line(
    '“Processing closed at ten. After ten I’m not a door. I’m a wall.”',
    '«Прийом закрито о десятій. Після десятої я не двері. Я стіна.»'
  ),
  'gate.answer.understood': line('“Understood.”', '«Зрозуміло.»'),

  // Interception.
  'interception.gesture': line(
    'Her umbrella has a QR code on it. It scans you before she does.',
    'На її парасолі QR-код. Він сканує тебе раніше, ніж вона.'
  ),
  'interception.say.case': line(
    '“Stop. That case belongs to an ongoing verification.”',
    '«Стійте. Цей ящик належить до перевірки, що триває.»'
  ),
  'interception.say.plain': line('“Stop. Your evening is being verified.”', '«Стійте. Ваш вечір перевіряють.»'),
  'interception.answer.talk': line('“I’m expected. You can call them and ask.”', '«Мене чекають. Можете подзвонити й спитати.»'),
  'interception.answer.escape': line('“Run.”', '«Тікати.»'),
  'interception.answer.evade': line('“Step back into the crowd.”', '«Відступити в натовп.»'),
  'interception.talk.say': line(
    '“Go. If I see you again, I’ll have to remember the first time.”',
    '«Ідіть. Якщо побачу вас знову, мені доведеться згадати перший раз.»'
  ),
  'interception.escape.george': line(
    'She’ll remember your face. Talking won’t work twice. Find cover in the next eight seconds.',
    'Вона запам’ятає ваше обличчя. Удруге розмова не спрацює. Знайдіть укриття протягом восьми секунд.'
  ),

  // Objects, in HIDZU's voice.
  'locker.say': line(
    'Contents held pending verification. Thank you for your patience.',
    'Вміст утримується до завершення перевірки. Дякуємо за терпіння.'
  ),
  'locker.empty.say': line('Locker empty. Discrepancy logged.', 'Шафа порожня. Розбіжність зафіксовано.'),
  'locker.answer.extract': line('Work the latch.', 'Відкрити засувку.'),
  'locker.answer.manifest': line('Read the manifest beside it.', 'Прочитати накладну поруч.'),
  'locker.answer.leave': line('Step away.', 'Відійти.'),
  'manifest.unread.say': line(
    'Rows of part numbers. Nothing here says medicine. Nothing here says anything.',
    'Рядки артикулів. Ніде не написано «ліки». Ніде взагалі нічого не написано.'
  ),
  'manifest.read.say': line(
    'Identity-scoring accelerators. Verifier inference modules. Consignee: ESD staging, Cold Iron.',
    'Прискорювачі оцінки ідентичності. Модулі інференсу верифікаторів. Одержувач: склад ESD, Cold Iron.'
  ),
  'manifest.answer.recognize': line('Read it properly.', 'Прочитати уважно.'),
  'manifest.answer.study': line('Study it.', 'Вивчити.'),
  'manifest.answer.copy': line('Copy it.', 'Скопіювати.'),
  'manifest.answer.leave': line('Leave it.', 'Залишити.'),
  'camera.early.say': line(
    'Maintenance window opens at 22:00. Have a verified evening.',
    'Вікно обслуговування відкривається о 22:00. Гарного перевіреного вечора.'
  ),
  'camera.say': line(
    'Feed status: nominal. Loop requests are not a supported feature.',
    'Стан потоку: штатний. Зациклення не є підтримуваною функцією.'
  ),
  'camera.answer.loop': line('Loop the cameras.', 'Зациклити камери.'),
  'camera.answer.leave': line('Step away.', 'Відійти.'),
  'coffee.say': line('HOT. SWEET. VERIFIED.', 'ГАРЯЧЕ. СОЛОДКЕ. ПЕРЕВІРЕНЕ.'),
  'coffee.used.say': line('The machine remembers you. It offers you water.', 'Автомат тебе пам’ятає. Пропонує воду.'),
  'coffee.answer.ground': line('Drink it slowly.', 'Пити повільно.'),
  'shrine.say': line(
    'Someone has left a ten-yen coin and a HIDZU badge with the photo scratched out.',
    'Хтось залишив монету в десять єн і бейдж HIDZU з видряпаним фото.'
  ),
  'shrine.answer.ground': line('Stand here a while.', 'Постояти тут трохи.'),
  'blend.say': line(
    'The queue faces the same way, like a sentence everyone agreed on.',
    'Черга дивиться в один бік, як речення, з яким усі погодилися.'
  ),
  'blend.answer.blend': line('Join the queue.', 'Стати в чергу.'),
  'departure.say': line(
    'Once you go, this is the night you restart from.',
    'Щойно вийдеш, з цієї миті почнеться кожна нова спроба.'
  ),
  'departure.answer.go': line('Go.', 'Іти.'),
  'departure.answer.notyet': line('Not yet.', 'Ще ні.'),

  // George, in his own scenes.
  'george.intro.title': line('Tokyo. One evening left.', 'Токіо. Залишився один вечір.'),
  'george.intro.say.1': line(
    '“Your father went into the Cold Iron investigation and didn’t come out. The next lead is in Miami. Lira can get you there if you help her tonight.”',
    '«Ваш батько пішов у розслідування Cold Iron і не повернувся. Наступний слід — у Маямі. Ліра може вас туди переправити, якщо ви допоможете їй сьогодні.»'
  ),
  'george.intro.say.2': line(
    '“Your safehouse is the corner building’s street door. Lira waits by the crossing. I can tell you what we know. I can’t open doors.”',
    '«Ваш сховок — вуличні двері кутового будинку. Ліра чекає біля переходу. Я скажу, що ми знаємо. Відчиняти двері я не вмію.»'
  ),
  'george.intro.controls': line(
    'Click to move · WASD · E interact · O observe',
    'Клік / WASD — рух · E — дія · O — огляд'
  ),
  'george.intro.answer.begin': line('Step outside.', 'Вийти на вулицю.'),
  'george.ask.open': line('“Here’s what I know, and what I don’t.”', '«Ось що я знаю, а що ні.»'),
  'george.ask.close': line(
    '“I know where the cameras looked. I don’t know what they inferred.”',
    '«Я знаю, куди дивилися камери. Я не знаю, які висновки вони зробили.»'
  ),
  'george.ask.answer.thanks': line('Thanks, George.', 'Дякую, George.'),

  // Locked-answer reasons and cost words for the window (V4a).
  'locked.watched': line('Not while watched', 'Не під наглядом'),
  'locked.pursuit': line('Lose the pursuit first', 'Спершу відірвіться від погоні'),
  'locked.noslip': line('No delivery slip', 'Немає накладної'),
  'locked.once': line('Only works once', 'Двічі не спрацює'),
  'locked.asked': line('Already asked', 'Уже питали'),
  'locked.nomap': line('Needs Naila’s camera map', 'Потрібна схема Найли'),
  'locked.after22': line('After 22:00', 'Після 22:00'),
  'locked.queueclosed': line('Queue closed', 'Черга розійшлася'),
  'locked.suspicion': line('Shake the suspicion first', 'Спершу позбудьтеся підозри'),
  'locked.lirafirst': line('Talk to Lira first', 'Спершу поговоріть із Лірою'),
  'locked.departfirst': line('Confirm departure first', 'Спершу підтвердьте вихід'),
  'locked.ability': line('Ability not lit', 'Здібність не активна'),
  'locked.warning': line('Needs Naila’s warning', 'Потрібне попередження Найли'),
  'locked.readfirst': line('Read it properly first', 'Спершу прочитайте уважно'),
  'locked.studymap': line('Study Naila’s map at the safehouse', 'Вивчіть схему Найли в сховку'),
  'locked.late': line('Too late tonight', 'Сьогодні вже пізно'),
  'check.no': line('no', 'немає'),
  'check.slip': line('Ban’s slip', 'Накладна Бана'),
  'check.warning': line('Naila’s warning', 'Попередження Найли'),
  'hint.lit': line('lit', 'активна'),
  'hint.locked': line('dimmed', 'згасла'),
  'hint.missing': line('not held', 'немає'),
  'hint.fact.known': line('you know this', 'ви це знаєте'),
  'hint.fact.missing': line('you don’t know this yet', 'ви цього ще не знаєте'),
  'cost.capture': line('Capture', 'Затримання'),

  // Endings of the evening (V5 §4): strips, narrator, people, George, buttons, summary.
  'ending.midnight.title': line('Reconciliation complete', 'Звірку завершено'),
  'ending.midnight.narrator': line(
    'The board at the stop changes its mind about tonight. The last bus doesn’t wait for anyone.',
    'Табло на зупинці передумало щодо цього вечора. Останній автобус нікого не чекає.'
  ),
  'ending.midnight.george.locker': line(
    '“Midnight came before the medkits left the locker. The route closed on schedule. Schedules are the one thing here that never lie.”',
    '«Північ настала раніше, ніж аптечки покинули шафу. Маршрут закрився за розкладом. Розклад — єдине, що тут ніколи не бреше.»'
  ),
  'ending.midnight.george.hands': line(
    '“Midnight came with the medkits still in your hands. Lira never got them, and the route closed.”',
    '«Північ настала, а аптечки були ще у ваших руках. Ліра їх так і не отримала, і маршрут закрився.»'
  ),
  'ending.capture.title': line('Verified', 'Перевірено'),
  'ending.capture.gesture': line(
    'She reads your name off her screen, politely, as if it were good news.',
    'Вона ввічливо читає ваше ім’я з екрана, ніби це добра новина.'
  ),
  'ending.capture.say': line('“Thank you for being verifiable.”', '«Дякуємо, що вас можна перевірити.»'),
  'ending.capture.george.second': line(
    '“She remembered your face from the first time. A second breakaway had nowhere to go.”',
    '«Вона запам’ятала ваше обличчя з першого разу. Другому ривку не було куди вести.»'
  ),
  'ending.capture.george.other': line(
    '“Security closed in before you found cover. That is what ended it.”',
    '«Охорона підійшла раніше, ніж ви знайшли укриття. Саме це все й закінчило.»'
  ),
  'ending.capture.report': line('What they saw', 'Що вони бачили'),
  'ending.breakdown.title': line('Breakdown', 'Зрив'),
  'ending.breakdown.narrator': line(
    'You sit down on the bench at the stop and wait to be found. It is the first time all evening you have stopped.',
    'Ви сідаєте на лаву зупинки й чекаєте, поки вас знайдуть. Уперше за весь вечір ви зупинилися.'
  ),
  'ending.breakdown.george': line(
    '“Paranoia reached its limit. You stopped running before anyone stopped you. Find cover sooner next time, or rest at the safehouse before it climbs.”',
    '«Параноя досягла межі. Ви зупинилися раніше, ніж вас зупинили. Наступного разу шукайте укриття раніше або відпочиньте у сховку, поки вона не виросла.»'
  ),
  'ending.bittersweet.title': line('Route closed', 'Маршрут закрито'),
  'ending.bittersweet.gesture': line(
    'She is holding your unvalidated credential the way people hold a receipt for something that already broke.',
    'Вона тримає твій непідтверджений пропуск так, як тримають чек за річ, що вже зламалася.'
  ),
  'ending.bittersweet.say': line(
    '“The medicine made it. You didn’t. Around here that counts as a good night.”',
    '«Ліки дійшли. Ти — ні. Тут це вважається добрим вечором.»'
  ),
  'ending.bittersweet.george': line(
    '“The medkits reached the clinic. The credential wasn’t validated before midnight, so the route forgot you.”',
    '«Аптечки дісталися клініки. Пропуск не підтвердили до півночі, тож маршрут вас забув.»'
  ),
  'ending.success.title': line('The medicine is at the clinic. You are on the route.', 'Ліки в клініці. Ви — на маршруті.'),
  'ending.success.george': line(
    '“The route believes in you until six. I’d leave before it changes its mind.”',
    '«Маршрут вірить у вас до шостої. Я б поїхав раніше, ніж він передумає.»'
  ),
  'ending.button.restart': line('Restart from departure', 'Заново з виходу'),
  'ending.button.newgame': line('New game', 'Нова гра'),
  'ending.button.menu': line('Menu', 'Меню'),
  'ending.button.end': line('End demo', 'Завершити демо'),
  'ending.button.stay': line('Stay in the quarter', 'Лишитися в кварталі'),
  'summary.spare': line('min to spare', 'хв у запасі'),
  'summary.public': line('public delivery', 'публічна доставка'),
  'summary.service': line('service side', 'службовий бік'),
  'summary.peak': line('peak', 'пік'),
  'summary.interception.one': line('interception', 'перехоплення'),
  'summary.interception.many': line('interceptions', 'перехоплення'),
  'summary.interception.genitive': line('interceptions', 'перехоплень'),
  'summary.coldiron.copy': line('Cold Iron copy', 'копія Cold Iron'),
  'summary.coldiron.seen': line('Cold Iron seen', 'Cold Iron побачено'),

  // Object panels and summaries that show data (V4a).
  'dossier.answer.feed': line('Read the civic feed.', 'Читати міську стрічку.'),
  'dossier.answer.close': line('Close the dossier.', 'Закрити досьє.'),
  'feed.answer.back': line('Back to the dossier.', 'Назад до досьє.'),
  'george.ask.answer.dossier': line('Show me what we have.', 'Покажіть, що в нас є.'),
  'departure.contacts': line('Contacts', 'Контакти'),
  'departure.consulted': line('talked', 'розмовляли'),
  'departure.skipped': line('skipped', 'пропущено'),
  'departure.abilities': line('Abilities', 'Здібності'),
} satisfies Record<string, Level0DialogueLine>;

export type Level0DialogueLineId = keyof typeof LEVEL0_DIALOGUE_COPY;

export const dialogueLine = (id: Level0DialogueLineId, ukrainian: boolean): string =>
  LEVEL0_DIALOGUE_COPY[id][ukrainian ? 'uk' : 'en'];
