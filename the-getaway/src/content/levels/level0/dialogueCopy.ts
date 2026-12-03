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
  'registry.hero': line('UNTAGGED', 'UNTAGGED · БЕЗ ЗАПИСУ'),
  'registry.borrowed': line('→ BAN', '→ БАН'),
  'registry.brant': line('Ban · on shift', 'Бан · на зміні'),
  'registry.lira': line('Lira · revoked', 'Ліра · статус анульовано'),
  'registry.naila': line('Naila · contractor', 'Найла · підрядник'),
  'registry.security': line('HIDZU · security', 'HIDZU · охорона'),
  'registry.commuter': line('Indexed', 'Реєстр · ОК'),
  'registry.firstTag': line('The camera sees your face, but all it has for a name is UNTAGGED.', 'Камера бачить твоє обличчя, а замість імені в неї лише UNTAGGED.'),
  'observation.camera': line('Camera 01', 'Камера 01'),
  'observation.terminal': line('Terminal', 'Термінал'),
  'observation.log': line('Gate · Log', 'Пост · Журнал'),
  'observation.locker': line('Cooler · Lot 041', 'Холодильник · Партія 041'),
  'observation.apron': line('Loading apron', 'Вантажний двір'),
  'observation.blind': line('9s blind', '9 с сліпого вікна'),
  // Names and object plates.
  'name.lira': line('Lira', 'Ліра'),
  'name.naila': line('Naila', 'Найла'),
  'name.brant': line('Ban', 'Бан'),
  'name.gate': line('HIDZU delivery check', 'Пост доставок HIDZU'),
  'name.interception': line('HIDZU security', 'Охорона HIDZU'),
  'name.george': line('George', 'Джордж'),
  'plate.locker': line('HIDZU · Cold storage', 'HIDZU · Холодильна шафа'),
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
    '“They struck the clinic off the recipients list and kept our insulin. HIDZU calls that compliance.”',
    '«Нас викреслили зі списку одержувачів, а наш інсулін лишили собі. HIDZU називає це дотриманням правил.»'
  ),
  'lira.request.say': line(
    '“Eleven people need that insulin tonight. Bring it back and find out where the warehouse says it went.”',
    '«Одинадцятьом людям сьогодні потрібен інсулін. Принеси його й дізнайся, куди він подівся за документами.»'
  ),
  'lira.answer.stakes.read': line('“Why can’t the clinic just appeal?”', '«Чому клініка просто не оскаржить?»'),
  'lira.answer.stakes.ask': line('“Tell me what happened.”', '«Розкажи, що сталося.»'),
  'lira.answer.accept': line('“I’ll bring it back.”', '«Я його поверну.»'),
  'lira.answer.leave': line('“Not tonight.”', '«Не сьогодні.»'),
  'lira.stakes.say': line(
    '“An appeal needs a recognized clinic. We stopped being recognized on Tuesday. Nobody sent the patients a memo.”',
    '«Для оскарження потрібна визнана клініка. Нас перестали визнавати у вівторок. Пацієнтам службової записки ніхто не надіслав.»'
  ),
  'lira.stakes.outcome': line(
    'She isn’t asking for herself. She is asking for her patients.',
    'Вона просить не для себе. Вона просить для своїх пацієнтів.'
  ),
  'lira.accept.say.1': line(
    '“The box sits in a cooler inside HIDZU’s warehouse, past the delivery post. Our clinic’s number on the seal, their word ‘destroyed’ on the paperwork.”',
    '«Коробка в холодильнику на складі HIDZU, за постом доставок. На пломбі номер нашої клініки, у паперах — їхнє слово „знищено“.»'
  ),
  'lira.accept.say.2': line(
    '“Ban, under the corner lamp, can walk you in on his name. If a camera films you carrying the box out, they take his next delivery. Naila at the shelter knows the back way.”',
    '«Бан під ліхтарем на розі може провести тебе під своїм іменем. Якщо камера зніме, як ти виносиш коробку, наступну доставку заберуть у нього. Найла на зупинці знає обхід.»'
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
    '“The box is still in their cooler. Midnight is still at midnight.”',
    '«Коробка досі в їхньому холодильнику. Північ досі опівночі.»'
  ),
  'lira.answer.onway': line('“On my way.”', '«Уже йду.»'),
  'lira.handoff.gesture': line(
    'She checks the number on the seal against her receipt twice, the way you count stairs in the dark.',
    'Вона двічі звіряє номер на пломбі зі своєю квитанцією — так рахують сходинки в темряві.'
  ),
  'lira.handoff.say': line(
    '“Eleven people get their insulin tonight. HIDZU will call it a discrepancy.”',
    '«Одинадцятеро людей отримають інсулін сьогодні. HIDZU назве це розбіжністю.»'
  ),
  'lira.answer.handoff': line('“It’s yours.”', '«Це ваше.»'),
  'lira.answer.nothere': line('“Not here.”', '«Не тут.»'),
  'lira.after.say': line(
    '“Lot 041, seal intact. Take my receipt. Match the lot number before they close the books.”',
    '«Партія 041, пломба ціла. Тримай квитанцію. Звір номер партії, поки відомість відкрита.»'
  ),
  // Lira's second line at the handoff, by how the evening went (V5 §4, GDR-MIS-014).
  'lira.debrief.clean': line(
    '“All of them. And nobody saw you. That’s the nicest thing I can say about anyone tonight.”',
    '«Усі. І тебе ніхто не бачив. Це найкраще, що я сьогодні можу про когось сказати.»'
  ),
  'lira.debrief.chase': line(
    '“You brought half of HIDZU’s attention with it. Don’t bring that here twice.”',
    '«А з нею ти привів половину уваги HIDZU. Не приводь її сюди вдруге.»'
  ),
  'lira.debrief.coldiron': line(
    '“That manifest isn’t medicine. It may be why they wanted us quiet. Keep it at the safehouse, not on you.”',
    '«Цей маніфест — не ліки. Можливо, через нього нас і хотіли змусити мовчати. Тримай його в сховку, не при собі.»'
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
    '“Their feed terminal sits behind the booth like a boiler nobody services. With my map, the cameras watch the same minute twice.”',
    '«Термінал камер стоїть за будкою, як бойлер, який ніхто не обслуговує. З моєю схемою камери двічі дивитимуться ту саму хвилину.»'
  ),
  'naila.consult.say.2': line(
    '“The service gap leaks like old plumbing once the evening shift starts. Wait for the patrol to turn its back on the hatch. It always does.”',
    '«Службовий прохід протікає, як старі труби, щойно заступає вечірня зміна. Дочекайся, поки патруль стане до люка спиною. Він завжди стає.»'
  ),
  'naila.consult.say.3': line(
    '“There’s a manifest on the desk inside. If it lists verifier modules for Cold Iron, that isn’t medicine. I used to install the small ones. I didn’t ask either.”',
    '«На столі всередині лежить накладна. Якщо там модулі верифікаторів для Cold Iron — це не ліки. Я колись ставила менші. Теж нічого не питала.»'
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
    '“No tag over your head. The gate won’t know what to call you.”',
    '«Над тобою жодної мітки. На посту не знатимуть, як тебе записати.»'
  ),
  'brant.answer.consult': line('“How does a delivery get in?”', '«Як доставка потрапляє всередину?»'),
  'brant.answer.leave': line('“Not now.”', '«Не зараз.»'),
  'brant.consult.say.1': line(
    '“In the evening rush they let in anything with a name in the registry. After ten they don’t let in the rain.”',
    '«У вечірній наплив пропускають усе, що має ім’я в реєстрі. Після десятої не пускають навіть дощ.»'
  ),
  'brant.consult.say.2': line(
    '“Give them my name. Say you’re collecting a held delivery, then wait in the lane like it’s your hundredth time. Bored people get waved through.”',
    '«Назвися мною. Скажи, що забираєш затриману доставку, і чекай у смузі так, ніби робиш це всоте. Знудьгованих пропускають.»'
  ),
  'brant.consult.say.3': line(
    '“My name gets you into the yard. Get filmed carrying anything out and my next delivery goes to someone else. A name isn’t a coat. You can’t hand it back wet.”',
    '«Моє ім’я пропустить тебе у двір. Якщо камера зніме, як ти щось виносиш, мою наступну доставку віддадуть іншому. Ім’я — не куртка. Мокрим його не повернеш.»'
  ),
  'brant.consult.outcome': line(
    'He tears a slip with his name on it off his pad and hands it over like a train ticket.',
    'Він відриває з блокнота накладну зі своїм іменем і простягає її, як квиток на потяг.'
  ),
  'brant.return.say': line(
    '“Slip’s good while the gate’s taking deliveries. After that it’s just paper with my name on it.”',
    '«Накладна діє, поки пост приймає доставки. Потім це просто папірець із моїм іменем.»'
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
  'gate.open.say': line(
    '“UNTAGGED. Hm. The form has no box for that. I need a registered name.”',
    '«UNTAGGED. Хм. У формі немає такої графи. Мені потрібне ім’я з реєстру.»'
  ),
  'gate.answer.enter': line('Sign in as Ban', 'Записатися під іменем Бана'),
  'gate.answer.wrong': line('“Wrong gate.”', '«Не той пост.»'),
  'gate.enter.outcome': line(
    'He enters Ban’s name in the gate log and raises the barrier.',
    'Він записує ім’я Бана в журнал і піднімає шлагбаум.'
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
    '“Stop. That box belongs to an ongoing verification.”',
    '«Стійте. Ця коробка належить до перевірки, що триває.»'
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
    'She has your face now. Talking won’t work on her twice. Get out of her sight — fast.',
    'Тепер у неї є твоє обличчя. Удруге розмова з нею не спрацює. Зникни з її поля зору — швидко.'
  ),

  // Objects, in HIDZU's voice.
  'locker.say': line(
    'Contents held pending verification. Thank you for your patience.',
    'Вміст утримується до завершення перевірки. Дякуємо за терпіння.'
  ),
  'locker.empty.say': line('Cooler empty. Discrepancy logged.', 'Холодильник порожній. Розбіжність зафіксовано.'),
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
    'Maintenance window opens at 21:00. Have a verified evening.',
    'Вікно обслуговування відкривається о 21:00. Гарного перевіреного вечора.'
  ),
  'camera.say': line(
    'Feed status: nominal. Loop requests are not a supported feature.',
    'Стан потоку: штатний. Зациклення не є підтримуваною функцією.'
  ),
  'camera.answer.wipe': line('Wipe gate footage', 'Стерти відеозапис із журналу'),
  'identity.signed': line('LOGGED AS: BAN', 'У ЖУРНАЛІ: БАН'),
  'identity.traced': line('TRACE ON BAN', 'СЛІД НА БАНІ'),
  'identity.wiped': line('LOG WIPED', 'ЖУРНАЛ ОЧИЩЕНО'),
  'identity.trace.cue': line("Trace bound to Ban. Leave, or wipe the footage at the terminal.", "Слід прив'язано до Бана. Ідіть або зітріть відеозапис на терміналі."),
  'identity.trace.locker': line(
    'Take the box, then leave or wipe the footage at the terminal',
    'Заберіть коробку, потім ідіть або зітріть відеозапис на терміналі'
  ),
  'identity.trace.choice': line('Leave, or wipe the footage at the terminal', 'Ідіть або зітріть відеозапис на терміналі'),
  'identity.trace.hint': line('The feed terminal sits behind the guard booth.', 'Термінал камер стоїть за будкою охорони.'),
  'ending.ban.traced': line("Ban's next delivery has been reassigned. They have the footage and his name.", "Наступну доставку Бана віддали іншому. У них є відео та його ім'я."),
  'ending.ban.logged': line("Ban's name is in the gate log. His next delivery is still on the board.", "Ім'я Бана є в журналі поста. Наступна доставка досі за ним."),
  'ending.ban.unused': line("Ban's name never went in the gate log for this lot. He keeps his next delivery.", "У журналі поста немає підпису Бана за цю партію. Наступна доставка за ним."),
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
  'george.intro.title': line('Tokyo, 2036. One evening, one district.', 'Токіо, 2036. Один вечір, один квартал.'),
  'george.intro.say.1': line(
    '“Fourteen months ago someone erased your record. Cameras still see a face, just no name. Lira once sewed up your arm. This week HIDZU struck her clinic off its list.”',
    '«Чотирнадцять місяців тому хтось стер твій запис. Камери бачать обличчя, але не ім’я. Колись Ліра зашила тобі руку. Цього тижня HIDZU викреслила її клініку зі списку.»'
  ),
  'george.intro.say.2': line(
    '“Lira is by the crossing. Curfew at ten. At midnight the warehouse closes its ledger, and after that nothing happened. Your room is above the corner café; use the street door.”',
    '«Ліра біля переходу. О десятій комендантська. Опівночі склад закриє відомість, і після цього нічого не відбувалося. Твоя кімната над кав’ярнею на розі, вхід із вулиці.»'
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
  'george.ask.answer.thanks': line('Thanks, George.', 'Дякую, Джордже.'),

  // Locked-answer reasons and cost words for the window (V4a).
  'locked.watched': line('Not while watched', 'Не під наглядом'),
  'locked.pursuit': line('Lose the pursuit first', 'Спершу відірвіться від погоні'),
  'locked.noslip': line('Ask Ban for his protocol', 'Дізнайтеся протокол у Бана'),
  'locked.once': line('Only works once', 'Двічі не спрацює'),
  'locked.asked': line('Already asked', 'Уже питали'),
  'locked.nomap': line('Needs Naila’s camera map', 'Потрібна схема Найли'),
  'locked.queueclosed': line('Queue closed', 'Черга розійшлася'),
  'locked.suspicion': line('Shake the suspicion first', 'Спершу позбудьтеся підозри'),
  'locked.lirafirst': line('Talk to Lira first', 'Спершу поговоріть із Лірою'),
  'locked.departfirst': line('Confirm departure first', 'Спершу підтвердьте вихід'),
  'locked.ability': line('Ability not lit', 'Здібність не активна'),
  'locked.warning': line('Needs Naila’s warning', 'Потрібне попередження Найли'),
  'locked.readfirst': line('Read it properly first', 'Спершу прочитайте уважно'),
  'locked.studymap': line('Study Naila’s map at the safehouse', 'Вивчіть схему Найли в сховку'),
  'locked.late': line('Too late tonight', 'Сьогодні вже пізно'),
  'locked.handoff_cover': line('Hide in cover (Shift) until the guards lose you', 'Сховайтеся в укритті (Shift), доки охорона вас не загубить'),
  'check.no': line('no', 'немає'),
  'check.slip': line('Ban’s delivery protocol', 'Протокол доставки Бана'),
  'check.warning': line('Naila’s warning', 'Попередження Найли'),
  'hint.lit': line('lit', 'активна'),
  'hint.locked': line('dimmed', 'згасла'),
  'hint.missing': line('not held', 'немає'),
  'hint.fact.known': line('you know this', 'ви це знаєте'),
  'hint.fact.missing': line('you don’t know this yet', 'ви цього ще не знаєте'),
  'cost.capture': line('Capture', 'Затримання'),

  // Endings of the evening (V5 §4): strips, narrator, people, George, buttons, summary.
  'ending.midnight.title': line('Midnight', 'Північ'),
  'ending.midnight.narrator': line(
    'The yard lights go off one by one. Somewhere a clerk closes the ledger and goes home.',
    'Ліхтарі у дворі гаснуть один за одним. Десь черговий закриває відомість і йде додому.'
  ),
  'ending.midnight.george.locker': line(
    '“Midnight came with the box still in their cooler. The ledger closed on schedule. Schedules are the one thing here that never lie.”',
    '«Північ настала, а коробка ще в їхньому холодильнику. Відомість закрили за розкладом. Розклад — єдине, що тут ніколи не бреше.»'
  ),
  'ending.midnight.george.hands': line(
    '“Midnight came with the box still in your hands. Lira never got it.”',
    '«Північ настала, а коробка досі у твоїх руках. Ліра її так і не отримала.»'
  ),
  'ending.capture.title': line('Detained', 'Затримано'),
  'ending.capture.gesture': line(
    'She reads the empty name field on her screen twice, as if it might fill itself in.',
    'Вона двічі перечитує порожню графу імені на екрані, ніби та може заповнитися сама.'
  ),
  'ending.capture.say': line(
    '“No name. That’s all right. We have your face.”',
    '«Імені немає. Нічого. У нас є ваше обличчя.»'
  ),
  'ending.capture.george.second': line(
    '“She remembered your face from the first time. A second breakaway had nowhere to go.”',
    '«Вона запам’ятала твоє обличчя з першого разу. Другому ривку не було куди вести.»'
  ),
  'ending.capture.george.other': line(
    '“Security closed in before you found cover. That is what ended it.”',
    '«Охорона підійшла раніше, ніж ти знайшов укриття. Саме це все й закінчило.»'
  ),
  'ending.capture.report': line('What they saw', 'Що вони бачили'),
  'ending.breakdown.title': line('Breakdown', 'Зрив'),
  'ending.breakdown.narrator': line(
    'The stop is still lit. The queue has gone home. Nobody is looking at you, and it doesn’t help.',
    'Зупинка ще світиться. Черга розійшлася. Ніхто на тебе не дивиться, і це не допомагає.'
  ),
  'ending.breakdown.george': line(
    '“You sat down under the transit awning, and the rain kept to its schedule. I kept talking. I don’t know if you heard any of it.”',
    '«Ти сів під навісом зупинки, а дощ ішов за розкладом. Я говорив далі. Не знаю, чи ти щось почув.»'
  ),
  'ending.bittersweet.title': line('Ledger closed', 'Відомість закрито'),
  'ending.bittersweet.gesture': line(
    'She checks the number on the box against the receipt you never used.',
    'Вона звіряє номер на коробці з квитанцією, яку ти так і не використав.'
  ),
  'ending.bittersweet.say': line(
    '“The medicine made it. The record didn’t. Tomorrow the warehouse will certify the next lot the same way.”',
    '«Ліки дійшли. Запис — ні. Завтра склад так само засвідчить наступну партію.»'
  ),
  'ending.bittersweet.george': line(
    '“The insulin reached the clinic. Nobody matched the extract before midnight, so the warehouse still signs for itself.”',
    '«Інсулін дійшов до клініки. Витяг до півночі ніхто не звірив, тож склад і далі сам за себе розписується.»'
  ),
  'ending.success.title': line('Lot 041 exposed', 'Партію 041 викрито'),
  'ending.success.george': line(
    '“Two records, one lot. That’s the first thing in this district HIDZU can’t certify away.”',
    '«Два записи, одна партія. Це перше в цьому кварталі, що HIDZU не зможе просто списати.»'
  ),
  // The line each ending closes on (docs/concept/untagged.md §6); the evening summary repeats it.
  'ending.success.line': line(
    'Lira has lot 041. The warehouse certified its destruction. Starting tomorrow, it takes two signatures to release a shipment.',
    'Партія 041 у Ліри. Склад засвідчив її знищення. Із завтрашнього дня кожна видача потребує другого підпису.'
  ),
  'ending.bittersweet.line': line(
    'Lira has the insulin. The ledger closed before you could match the number.',
    'Інсулін у Ліри. Відомість закрили, перш ніж ти встиг звірити номер.'
  ),
  'ending.midnight.line': line(
    'Midnight. Eleven patients are still waiting for their insulin.',
    'Північ. Одинадцятеро пацієнтів досі чекають на інсулін.'
  ),
  'ending.capture.line': line(
    'The guard recognised your face. The name field on the arrest report is blank.',
    'Охоронець упізнав тебе. Графа «Ім’я» у протоколі затримання порожня.'
  ),
  'ending.breakdown.line': line(
    'You sit down on the bench. George keeps talking. You can’t get up.',
    'Ти сідаєш на лавку. Джордж далі щось говорить. Підвестися вже несила.'
  ),
  // George's playstyle-aware closing lines (traced_to_ban > chase > clean) and the witness bridge (spec §5.4, §6).
  'ending.success.george.clean': line(
    '“No trace on Ban, no chase in the yard. Two records, one lot. Even HIDZU can’t certify both.”',
    '«Жодного сліду на Бані, жодної погоні у дворі. Два записи, одна партія. Обидва навіть HIDZU не засвідчить.»'
  ),
  'ending.success.george.chase': line(
    '“Loud night. They’ll file the noise under weather. The two records stay filed under Lot 041.”',
    '«Гучна ніч. Шум вони спишуть на погоду. А два записи так і лишаться під партією 041.»'
  ),
  'ending.success.george.traced_to_ban': line(
    '“Lot 041 is exposed. Ban’s name is still in the gate log, under the footage. The ledger broke, and the bill went to the man with the hand truck.”',
    '«Партію 041 викрито. А ім’я Бана досі в журналі поста, під записом камер. Відомість тріснула, і рахунок прийшов чоловікові з візком.»'
  ),
  'ending.bittersweet.george.clean': line(
    '“Nobody saw you, and the insulin got out. Midnight reached the extract first, so the warehouse still signs for itself.”',
    '«Тебе ніхто не бачив, і інсулін вийшов. Але до витягу першою дісталася північ, тож склад і далі сам за себе розписується.»'
  ),
  'ending.bittersweet.george.chase': line(
    '“You carried the insulin past half the district’s attention. The paperwork outran you. The patients are fine. So, unfortunately, is the ledger.”',
    '«Ти проніс інсулін повз половину уваги кварталу. Папери виявилися швидшими. Пацієнти в порядку. На жаль, відомість теж.»'
  ),
  'ending.bittersweet.george.traced_to_ban': line(
    '“Lira has the insulin. The ledger closed without a single question, and Ban’s name is still under the footage. I don’t know yet what that costs him.”',
    '«Інсулін у Ліри. Відомість закрили без жодного питання, а ім’я Бана досі під записом камер. Скільки це йому коштуватиме, я ще не знаю.»'
  ),
  'ending.witness.witnessed': line(
    'District security opened a description file: unidentified male, dark coat, name field blank.',
    'Охорона кварталу завела орієнтування за прикметами: невідомий у темній куртці, графа імені порожня.'
  ),
  'ending.witness.unseen': line(
    'No witness put a face to the evening. The ledger still has no line for you.',
    'Жоден свідок не зв’язав обличчя з цим вечором. У відомостях для тебе досі немає рядка.'
  ),
  'menu.premise': line(
    'The city erased you fourteen months ago. Tonight there is insulin in a warehouse cooler and a lie in a ledger.',
    'Місто стерло тебе чотирнадцять місяців тому. Сьогодні в холодильнику на складі лежить інсулін, а у відомості — брехня.'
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

  // Safehouse reconciliation (slice step 7): Lira's receipt against the warehouse extract.
  'reconcile.title': line('Reconciliation · Lot 041', 'Звірка · Партія 041'),
  'reconcile.receipt.kicker': line('Clinic receipt', 'Квитанція клініки'),
  'reconcile.receipt.lot': line('Lot 041 · Insulin', 'Партія 041 · Інсулін'),
  'reconcile.receipt.detail': line('Seal intact · Delivered to Lira’s clinic', 'Пломба ціла · Передано в клініку Ліри'),
  'reconcile.receipt.sign': line('Received · Lira, clinic', 'Отримала · Ліра, клініка'),
  'reconcile.extract.kicker': line('HIDZU warehouse extract', 'Витяг зі складу HIDZU'),
  'reconcile.extract.lot': line('Lot 041 · Destroyed', 'Партія 041 · Знищено'),
  'reconcile.extract.text': line(
    'HIDZU warehouse manifest extract · Insulin · Lot 041. Lot destroyed. Certified by the HIDZU warehouse.',
    'Витяг зі складського маніфесту HIDZU · Інсулін · Партія 041. Партію знищено. Засвідчив склад HIDZU.'
  ),
  'reconcile.extract.manifest': line('+ Cold Iron manifest copy', '+ Копія маніфесту Cold Iron'),
  'reconcile.extract.query': line(
    'Registry query: record erased 14 months ago · reason sealed',
    'Запит реєстру: запис видалено 14 місяців тому · підстава прихована'
  ),
  'reconcile.expose': line('Log discrepancy and expose', 'Зафіксувати розбіжність і викрити'),
  'reconcile.other': line('Other safehouse actions', 'Інші дії у сховку'),
  'reconcile.leave': line('Return to the street', 'Повернутися на вулицю'),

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
