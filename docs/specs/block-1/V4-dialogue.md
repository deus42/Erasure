# V4. Диалог: окно, голос, граф

Статус: утверждена Deus 2026-10-21 (вопросы 1–3 раздела 10 V4a). Дата: 2026-10-21.

**Доставка — 2026-10-23, GET-225.** V4a/V4b в main: документы `f78891f5`, реализация `7e70475c`; окно, голос EN/UK и имя Ban проверялись вживую, проверка закоммиченной сборки Deus остаётся открыта. V4c подготовлен отдельно в `dialogueGraph.ts` и `dialogueGraphActions.ts`, production caller отсутствует. Передача общих файлов, подключение, строка George после успешного escape и живое доказательство ещё впереди. GET-225 остаётся In Progress; подробности в `progress/GET-225.md`.

Авторитет, по убыванию:

- решения Deus: `docs/slice-bible.md`, разделы 2, 3, 8; `reports/the-getaway-dialogue-analysis-2026-10-18.md`, разделы 8–9 (принцип плотности);
- реестр: `GDR-DLG-004` (голос), `GDR-DLG-005` (окно), `GDR-RPG-004` (закрытый ответ виден с причиной), `GDR-UI-007` (цвета), `GDR-UI-008` (док);
- кадр-контракт: макет v9 `frames/v9/ui-mockup-v9.html`, раздел «Диалог: первая встреча с Лирой», вариант «Предложение» (`.pd-card`);
- каноны: `memory-bank/01 MVP/90 Dialogue.md`, Plot Bible §11.

Сейчас разговор — экран правил: моноширинная речь, карточка «SITUATION GATE» с полями «Chosen path / Condition», системные строки («Clear and unobserved.») внутри речи Лиры, нет портрета, нет клавиш 1–9, первая кнопка выглядит рекомендованной. Кадры «было»: `output/v4/before/` (EN 1920, UK 1280; вступление, Лира, Найла).

V4 делится на три пакета. Каждый — отдельный коммит и отдельный показ Deus с кадрами «было/стало»:

| Пакет | Что | Делает | Зависит от |
| --- | --- | --- | --- |
| V4a | Окно диалога и объектная панель; данные ответа без правил в тексте | Claude | Коммит Y1 (он меняет `hidzuOperationDialogue.ts`) |
| V4b | Голос: все сцены в утверждённом тоне, жесты, строки исхода; тексты в одном модуле | Claude | Сцена Лиры на приёмку тона — сразу (раздел V4b.6); код текстов — после V4a |
| V4c | Граф диалогов вместо `switch`: узлы, хаб тем, «уже спрашивал», варианты по состоянию | Астра | Y1, V4b |

## V4a. Окно диалога

### 1. Цель

Разговор выглядит как разговор: портрет, жест, реплика и 3–4 ответа под цифрами. Проверка — чип перед ответом, цена — справа, только если она есть. Мир виден. Правила не в речи.

### 2. Кадр-контракт

v9, `.pd-card`, с заменами:

| В v9 | В игре |
| --- | --- |
| `--warm` на имени и на горящем чипе | Имя — `--ui-text`; горящий чип — `--ui-blue` (амбер — только шаг, время и цена, `GDR-UI-007`) |
| `.cost.time` `--warm` | `--ui-amber` |
| `.cost.par` `#7fa6e6` | `--ui-blue` |
| `--panel` | `--ui-glass` |
| `--line` | `--ui-line` |
| Затемнение мира | Затемнение `--ui-dim` поверх мира, док виден под ним (как сейчас) |

### 3. Вход

- `src/components/level0/HidzuEpisodeInteraction.tsx`, `.css` — сейчас рисует все узлы операции и эпизода; `Level0GateVerdict.tsx` — карточка «SITUATION GATE».
- `src/game/level0/episode/hidzuOperationDialogue.ts` — `getOperationDialogue(run, uk)` возвращает `{speaker, title, lines, choices[{id, label, disabled}]}`; проверки и цены зашиты в текст ответа (« · Read People», « · five minutes», « · +5 Paranoia»); строка `safety` добавляется в речь.
- `hidzuOperation.ts` — `operationGate(run, id, allowCosted)`, `chooseOperation` (эффекты; не трогаем).
- Карта «ответ → проверка» сейчас в `HidzuEpisodeInteraction.tsx` (`gates` по узлу).
- Портреты GET-206: `public/portraits/level0/contact_lira.png`, `contact_naila.png`, `contact_brant.png`, `security_hidzu_identity.png`, `security_hidzu_service.png` (256×256).
- Цена: `describeLevel0ActionCost(minute, cost, uk)` (`currentStep.ts`, формат F0: «5 min → 18:35»).
- Клавиша Esc в Shell уже отправляет `leave` в открытый разговор.

### 4. Точные значения

**Данные окна** (новый модуль `src/game/level0/episode/dialogueView.ts`, строит вид из состояния; эффекты не меняет):

```ts
interface Level0DialogueView {
  kind: 'person' | 'object' | 'george';
  speakerId: string;            // 'lira' | 'naila' | 'brant' | 'guard' | 'interception' | 'locker' | 'terminal' | 'dossier' | 'feed' | 'george'
  name: string;                 // «Lira» / «Ліра»; для объекта — его табличка: «Service locker» / «Сервісна шафа»
  portrait?: string;            // только person
  gesture?: string;             // одна строка жеста, курсив; появится в V4b
  lines: string[];              // реплика; 1–2 абзаца
  outcome?: string;             // строка исхода прошлого выбора; появится в V4b
  answers: Level0DialogueAnswer[];
}
interface Level0DialogueAnswer {
  id: string;                   // тот же id, что уходит в OPERATION_CHOICE
  text: string;                 // слова игрока или действие, без проверок и цен
  check?: { label: string; lit: boolean };          // способность или факт
  cost?: { minutes?: number; paranoia?: number };   // показывается справа
  locked?: string;              // ответ виден, но недоступен: причина одной строкой
}
```

Проверка и цена берутся из `operationGate` и `LEVEL0_GATE_CATALOG` по карте «ответ → проверка», которая переезжает из `HidzuEpisodeInteraction.tsx` в `dialogueView.ts`. Текст ответа — без суффиксов « · …»: суффиксы уходят из `hidzuOperationDialogue.ts` (только тексты ответов; эффекты и узлы не меняются). Строка `safety` уходит из речи: если ответ недоступен из-за наблюдения, его причина — в `locked` («Not while watched» / «Не під наглядом»); если из-за погони — «Lose the pursuit first» / «Спершу відірвіться від погоні».

**Окно** (`src/components/level0/dialogue/Level0DialogueWindow.tsx`, `.css`):

| Элемент | Значение |
| --- | --- |
| Положение | По центру по горизонтали, низ — над доком: `bottom = высота дока + 16u`; ширина 880u (не больше `100vw − 32px`) |
| Карточка | `--ui-glass`, рамка 1px `--ui-line`, радиус 18u (как док), отступы 26u/30u, тень `--ui-shadow` |
| Сетка | Портрет 116u, промежуток 26u, остальное — текст |
| Портрет | 116×116u, радиус 6u, рамка 1px `--ui-line`; под ним имя: DM Mono 600 15u, `.18em`, верхний регистр, `--ui-text` |
| Жест | DM Sans 16u курсив, `--ui-muted`, высота строки 1.45 |
| Реплика | DM Sans 23u, `--ui-text`, высота строки 1.4; второй абзац — 18u |
| Строка исхода | DM Sans 15u, `--ui-text-soft`, над жестом, отделена линией `--ui-line` |
| Ответ | Сетка «клавиша 28u · текст · цена», отступы 9u/12u, радиус 6u, DM Sans 17u; наведение и фокус — фон `--ui-button` 18%; первый ответ ничем не выделен |
| Клавиша | 24×24u, DM Mono 600 12u, `--ui-muted`, рамка 1px `--ui-line`, радиус 4u; цифры 1–9 |
| Чип проверки | DM Mono 600 11u, `.1em`, верхний регистр, отступы 4u/7u, радиус 3u, перед текстом с зазором 10u. Горит: текст и рамка `--ui-blue`. Нет: `--ui-muted`, рамка `--ui-line`, после названия « · нет» / « · немає» |
| Цена | DM Mono 500 13u справа: время — `--ui-amber`, формат F0 «5 min → 18:35»; паранойя — `--ui-blue`, «+5 Paranoia» / «+5 параної» |
| Закрытый ответ | Текст `--ui-muted`, клавиша без цифры; причина вместо цены, `--ui-muted`. Нажатие ничего не делает |
| История | Только по запросу: H показывает над жестом последние реплики этой сцены (до 6 строк, 14u, `--ui-muted`, «LIRA» / «YOU» DM Mono 11u). Подсказка «H · History» в правом верхнем углу появляется, когда в сцене есть история |
| Клавиши | 1–9 выбирают открытый ответ; Esc — уйти (как сейчас); H — история; Tab ходит по ответам внутри окна |

Мелкие шрифты — `max(11px, …)`, как в доке. Компактный режим (`is-compact`): портрет 72u, реплика 19u, ширина `min(880u, 100vw − 32px)`.

**Объектная панель** (`kind: 'object'`) — терминал камер, шкафчик, досье, городская лента: та же карточка без портрета; сверху табличка объекта DM Mono 13u `--ui-blue`, `.14em`; текст DM Sans 17u; ответы те же. Досье сохраняет схему известных мест (SVG) в цветах токенов. George в объектах не говорит.

**Сцена George** (`kind: 'george'`) — вступление и «Ask George»: вместо портрета — орб George (`GeorgeOrb`, 76u), имя «George» `--ui-george`, линия слева 2u `--ui-george-line`. Это его сцена; в чужих он молчит.

**Что убирается:** `Level0GateVerdict` из окна разговора (карточка «SITUATION GATE»); системные строки в речи; амбер-полоса окна; моноширинная речь.

**Как сделано (2026-10-22, V4a и V4b одним проходом):**

- Вид окна строит `buildLevel0DialogueView(run, uk, lastAnswer)` в `dialogueView.ts` прямо из состояния операции и строк `dialogueCopy.ts`. `hidzuOperationDialogue.ts` окну больше не нужен: он остаётся для кнопок экрана сейфхауса (V2b) и дебрифа (V5), поэтому его суффиксы и строка `safety` в окно не попадают.
- Ответ, который закрывает разговор (брифинг Лиры, сдача ящика, проход поста, разговор с охраной, прощание Лиры), сначала показывает реплику собеседника и исход; ответ «продолжить» — из утверждённых строк — отправляет выбор. Esc в этот момент тоже отправляет выбор: игрок уже ответил.
- Причины закрытых ответов, кроме раздела 4: «Talk to Lira first», «Confirm departure first», «Shake the suspicion first», «Ability not lit», «Needs Naila’s warning», «Read it properly first», «Study Naila’s map at the safehouse», «Too late tonight» — EN и UK в `dialogueCopy.ts`.
- Окно стоит между доком и верхней шкалой: время и паранойя всегда видны (`GDR-UI-008`); длинные данные (досье, лента) прокручиваются внутри, ответы остаются на виду.
- Тем же проходом имя курьера «Ban» / «Бан» во всех видимых строках игры (C0, `GDR-SET-010`); внутренние ID `brant` не менялись.
- Не сделано: строка George после рывка в доке — сейчас у трёх исходов перехвата одна строка дока; остаётся для V4c.

### 5. Шаги

1. Кадры «было» (сделано: `output/v4/before/`).
2. `dialogueView.ts` и тесты: вид для каждого узла операции и эпизода; проверки, цены, закрытые ответы.
3. Тексты ответов без суффиксов в `hidzuOperationDialogue.ts`; `safety` из речи — в `locked`.
4. `Level0DialogueWindow` с клавишами 1–9, H, Esc; объектная панель; сцена George.
5. `HidzuEpisodeInteraction` рисует окно; `Level0GateVerdict` в разговоре не используется.
6. Живая проверка: Лира, Найла, Бан, охрана у ворот, шкафчик, досье, вступление. EN 1920, UK 1280, DPR 2. Кадры «было/стало».

### 6. Разрешённые файлы

- Новые: `src/game/level0/episode/dialogueView.ts`; `src/components/level0/dialogue/Level0DialogueWindow.tsx`, `.css`; тесты.
- Изменяемые: `HidzuEpisodeInteraction.tsx`, `.css`; `hidzuOperationDialogue.ts` — только тексты ответов и строка `safety`; `level0RpgCopy.ts` — только подписи «нет», «Not while watched», «Lose the pursuit first»; существующие тесты, которые искали старые тексты.

### 7. Заморожено

Узлы, эффекты и проверки (`hidzuOperation.ts`, `rpg/gates.ts`), часы, паранойя, сцена, док, верх HUD, экран сейфхауса (V2b).

### 8. Не делать

- Не писать новые реплики персонажей: голос — V4b.
- Не показывать все проверки сцены: только чип на ответе, где проверка есть.
- Не возвращать карточку «SITUATION GATE» и строки «Chosen path / Condition».
- Не выделять первый ответ как рекомендованный.
- Без уголков, бирюзы и амбера как темы.

### 9. Стоп и спроси

- Ответу нужна проверка, которой нет в `LEVEL0_GATE_CATALOG`.
- Окно не помещается над доком при 1280×720.
- Для закрытого ответа нет честной причины одной строкой.

### 10. Вопросы и ответы

| # | Вопрос | Ответ |
| --- | --- | --- |
| 1 | Окно — по центру или внизу над доком? | Решение Deus 2026-10-21: внизу над доком, как в v9; мир виден |
| 2 | Уход из разговора — отдельной кнопкой или последним ответом? | Решение Deus 2026-10-21: последним ответом под цифрой, как «4. Not tonight.» в v9; Esc тоже уводит. В V4a — нынешний текст «Return to the street», в V4b — реплика в голосе сцены |
| 3 | Пояснение проверки («почему горит / почему нет») | Решение Deus 2026-10-21: подсказка при наведении на чип; на экране — только причина закрытого ответа |

### 11. Приёмка

1. New Game → вступление в сцене George: орб, циан, без портрета.
2. Подойти к Лире, E: портрет, имя, реплика DM Sans, ответы 1–3 под цифрами. На «Why can’t the clinic appeal?» — синий чип READ PEOPLE; системных строк в речи нет.
3. Нажать 2 на клавиатуре — выбирается второй ответ. Esc — уйти.
4. Найла без защиты: на её ответе справа цена в паранойе синим («+5 Paranoia»). Бан без Negotiate: цена во времени амбером в формате F0 («N min → HH:MM»; числа — по Y1).
5. Под наблюдением: ответ с защищённым действием виден серым с причиной.
6. Шкафчик и досье — объектная панель без портрета и без George.
7. UK 1280×720: всё помещается над доком.
8. Кадры «было/стало» для каждого пункта.

Проверки для slice/UI/content после решения Deus 2026-10-22: живой New Game по изменённому поведению, релевантные валидаторы, `yarn lint` и `yarn build`. Не писать и не обновлять Jest; не запускать suite/coverage как gate. Тесты major functionality — только после одобрения Deus. AI Gamer — advisory на завершённом Feature или полном слайсе. Исторические результаты тестов сохраняют дату и сборку; это не требование повторить их.

## V4b. Голос

### 1. Цель

Люди говорят как люди, город — вежливо и страшно (`GDR-DLG-004`). Правила звучат как привычки персонажей; точные цифры — только на чипах и у George после сцены.

### 2. Образцы

Утверждённые образцы тона — `docs/slice-bible.md` §8 (Лира, охрана у ворот, перехват, George) и языки персонажей там же. Детали 2025 года (жестянка-койот, сумка, линзы) не возвращаем.

### 3. Объём

| Сцена | Что пишем | Ответов |
| --- | --- | --- |
| Лира, первая встреча | Жест, 2 реплики, ответы: ставки (Read People), где аптечки, «I’ll bring them back», уход | 3–4 |
| Лира, повторный визит (до сдачи) | Короткое напоминание, без пересказа брифинга | 2 |
| Лира, сдача аптечек | Жест, реплика, кредитка | 2 |
| Найла | Жест, системный взгляд, факт о камерах; ответ «What do I need to know?» с ценой | 2–3 |
| Бан | Жест, доставки и сроки; протокол и обход | 2–3 |
| Охрана у ворот | До 22:00 и после — по образцу | 2–3 |
| Перехват | Только два ответа | 2 |
| Шкафчик, терминал камер, досье, лента | Голос системы: табличка и короткие строки | — |
| George (вступление, «Ask George») | Точный, честный, сухой; цифры можно | 2 |
| Строки исхода | Одна строка рассказчика после выбора, меняющего что-то | по сцене |

Тексты — в одном модуле `src/content/levels/level0/dialogueCopy.ts` с устойчивыми ID строк (`lira.first.gesture`, `lira.first.say.1`, `lira.first.answer.stakes` …), EN и UK. `hidzuOperationDialogue.ts` берёт строки оттуда; граф V4c возьмёт те же ID.

### 4. Порядок

1. Сцена Лиры (первая встреча) в живой игре → приёмка тона Deus.
2. Остальные сцены → живой показ всех сцен.

### 5. Стоп и спроси

- Сцене нужна новая механика или новый факт.
- Правило нельзя сказать как привычку персонажа без цифры.

### 6. Сцена Лиры — на приёмку тона

Тон принят Deus 2026-10-21. Привязана к нынешним ответам (`read_stakes`, `accept`, `handoff`, `leave`), новой логики не требует. Реплики 1–2 брифинга сверены с Y1 (пост 21:00–22:00 только с накладной Бана; нужен хотя бы один контакт) и заменяют строку Лиры из Y1 4.12. Факты брифинга (`fact.lira.medkits_seized`, `public_entrance`, `curfew_service_side`, `midnight_deadline`, `passage_bargain`) по-прежнему выдаёт `accept`. Правило Y1 «хотя бы один контакт» звучит как её привычка. Цифры правил — только на чипах.

**Первая встреча**

| | EN | UK |
| --- | --- | --- |
| Жест | *She folds a pharmacy receipt into a paper crane and leaves it on the railing for the rain.* | *Вона складає аптечний чек у паперового журавлика й лишає його на поруччі для дощу.* |
| Реплика | “They took the clinic’s medicine and gave us a receipt. HIDZU calls that compliance.” | «Вони забрали ліки клініки й дали нам чек. HIDZU називає це дотриманням правил.» |
| 1 · READ PEOPLE | “Why can’t the clinic just appeal?” | «Чому клініка просто не оскаржить?» |
| 1 · без способности, цена | “Tell me what happened.” | «Розкажи, що сталося.» |
| 2 | “I’ll bring them back.” | «Я їх поверну.» |
| 3 | “Not tonight.” | «Не сьогодні.» |

**Ответ на 1**

| | EN | UK |
| --- | --- | --- |
| Реплика | “An appeal needs a recognized clinic. We stopped being recognized on Tuesday. The patients didn’t get the memo.” | «Для оскарження потрібна визнана клініка. Нас перестали визнавати у вівторок. Пацієнтам про це не сказали.» |
| Исход | She isn’t asking for herself. She is asking for her patients. | Вона просить не для себе. Вона просить для своїх пацієнтів. |

**Ответ на 2 (задание принято)**

| | EN | UK |
| --- | --- | --- |
| Реплика 1 | “The medkits are in a service locker behind the delivery checkpoint. The gate takes couriers between nine and ten, if they carry Ban’s slip. After ten there’s the service side, if you know where the fence forgets it’s a fence.” | «Аптечки в сервісній шафі за пунктом перевірки доставок. Пост пропускає кур’єрів з дев’ятої до десятої — якщо в них накладна Бана. Після десятої лишається сервісний бік — якщо знаєш, де паркан забуває, що він паркан.» |
| Реплика 2 | “Ban knows the slips. Naila knows the cameras. You need one of them. I’m not sending you in blind.” | «Бан знає накладні. Найла знає камери. Тобі потрібен хтось із них. Я не пошлю тебе наосліп.» |
| Реплика 3 | “Bring the case to me and you get a seat on the cargo route to Miami. Cargo doesn’t get asked questions. Validate it before midnight, while the route still believes in you.” | «Принеси ящик мені — і матимеш місце на вантажному маршруті до Маямі. Вантаж ніхто не розпитує. Підтверди пропуск до півночі, поки маршрут ще в тебе вірить.» |
| Исход | Lira nods once, the way people sign forms they intend to keep. | Ліра коротко киває — так підписують папери, які збираються дотримати. |

**Ответ на 3 (уход)**: “The rain can wait. The patients can’t.” / «Дощ може чекати. Пацієнти — ні.»

**Повторный визит, ящика нет**

| | EN | UK |
| --- | --- | --- |
| Жест | *The paper crane is still on the railing. It has gone soft at the edges.* | *Журавлик досі на поруччі. Краї вже розмокли.* |
| Реплика | “The locker is still behind the checkpoint. Midnight is still at midnight.” | «Шафа досі за пунктом перевірки. Північ досі опівночі.» |
| 1 | “On my way.” | «Уже йду.» |

**Сдача ящика**

| | EN | UK |
| --- | --- | --- |
| Жест | *She counts the medkits twice, the way you count stairs in the dark.* | *Вона двічі перераховує аптечки — так рахують сходинки в темряві.* |
| Реплика | “Eleven people get their medicine tonight. HIDZU will call it a discrepancy.” | «Одинадцятеро людей отримають ліки сьогодні. HIDZU назве це розбіжністю.» |
| 1 | “They’re yours.” (под наблюдением — закрыт: «Not while watched» / «Не під наглядом») | «Вони твої.» |
| 2 | “Not here.” | «Не тут.» |
| После сдачи | “Here’s your credential. Validate it at your terminal before midnight. After that the route forgets you were ever cargo.” | «Ось твій пропуск. Підтверди його у своєму терміналі до півночі. Після цього маршрут забуде, що ти взагалі був вантажем.» |
| Если копия накладной | “Cold Iron? Keep that copy somewhere without a password.” | «Cold Iron? Тримай ту копію там, де немає паролів.» |

### 7. Остальные сцены

Приняты Deus 2026-10-21. Привязаны к нынешним ответам и к правилам Y1. Цифры правил — на чипах и в цене справа; в речи только время суток. Где Y1 4.12 даёт свою строку, эта таблица её заменяет, сохраняя факты.

#### Найла

| | EN | UK |
| --- | --- | --- |
| Жест | *She reads the timetable on the bus shelter the way other people read faces.* | *Вона читає розклад на зупинці так, як інші читають обличчя.* |
| Реплика | “I used to keep their cameras awake. Now I’m one of the things they look past.” | «Колись я стежила, щоб їхні камери не спали. Тепер я одна з тих речей, повз які вони дивляться.» |
| 1 · `consult`, чип TRACE DISCIPLINE (сведения), цена Y1 | “What do I need to know?” | «Що мені треба знати?» |
| 2 · `leave` | “Another time.” | «Іншим разом.» |
| После разговора, 1 | “Their cameras don’t look for faces. They look for people who look like they’re thinking. The logistics cameras share one feed terminal by the service wall. Take my map home, learn it, and you can loop them once.” | «Їхні камери не шукають облич. Вони шукають людей, які мають вигляд, ніби про щось думають. Камери логістики сидять на одному терміналі біля сервісної стіни. Візьми мою схему додому, вивчи — і зможеш один раз їх зациклити.» |
| После разговора, 2 | “After ten the near end of the service screen opens. Go around it, keep to the sheltered side, then the east building. Let the patrol turn away before you touch the latch.” | «Після десятої ближній край сервісної огорожі відчиняється. Обійди його, тримайся укритого боку, потім східної будівлі. Дай патрулю відвернутися, перш ніж торкатися засувки.» |
| После разговора, 3 | “There’s a manifest beside the locker. If it says accelerators and verifier modules for Cold Iron, it isn’t medicine. Reading is free. Copying costs nerve.” | «Біля шафи лежить накладна. Якщо там прискорювачі й модулі верифікаторів для Cold Iron — це не ліки. Прочитати нічого не коштує. Скопіювати — коштує нервів.» |
| Исход | *She folds the map into a square small enough to forget.* | *Вона складає схему в квадратик, достатньо малий, щоб про нього забути.* |
| Повторно | “The cameras haven’t changed their minds.” · ответ “Thanks.” | «Камери своєї думки не змінили.» · відповідь «Дякую.» |
| После 22:00 (Y1) | “Curfew. I’m a person they count now. Go.” | «Комендантська. Тепер мене рахують. Іди.» |

#### Бан

| | EN | UK |
| --- | --- | --- |
| Жест | *He leans on a hand truck stacked with boxes marked FRAGILE in three languages, none of them his.* | *Він спирається на візок із коробками, на яких «КРИХКЕ» написано трьома мовами, і жодна з них не його.* |
| Реплика | “You look like someone who needs a delivery to exist.” | «Ти схожий на людину, якій треба, щоб якась доставка існувала.» |
| 1 · `consult`, чип NEGOTIATE (сведения), цена Y1 | “How does a delivery get in?” | «Як доставка потрапляє всередину?» |
| 2 · `leave` | “Not now.” | «Не зараз.» |
| После разговора, 1 | “Between nine and ten they let in anything with a slip. After ten they don’t let in the rain.” | «З дев’ятої до десятої пропускають усе, що має накладну. Після десятої не пускають навіть дощ.» |
| После разговора, 2 | “Say you’re collecting a held delivery. Then wait in the lane like you’ve done it a hundred times. Bored people get waved through.” | «Скажи, що забираєш затриману доставку. Потім чекай у смузі так, ніби робиш це всоте. Знудьгованих пропускають.» |
| После разговора, 3 | “That gets you into the yard. It doesn’t get you the medicine. Nobody signs for that.” | «Так ти потрапиш у двір. Ліків тобі так ніхто не видасть. За таке ніхто не розписується.» |
| Исход | *He tears a slip off his pad and hands it over like a train ticket.* | *Він відриває накладну з блокнота й простягає її, як квиток на потяг.* |
| Повторно | “Slip’s good until ten. After that it’s just paper.” · ответ “Got it.” | «Накладна дійсна до десятої. Потім це просто папір.» · відповідь «Зрозумів.» |
| После 21:30 (Y1) | “Last load’s out. So am I.” | «Останню доставку вивезено. Я теж іду.» |

#### Охрана у ворот (портрет `security_hidzu_identity`)

| | EN | UK |
| --- | --- | --- |
| Жест | *His tablet says HAVE A VERIFIED EVENING. He has read it aloud eleven times tonight.* | *На його планшеті написано «ГАРНОГО ПЕРЕВІРЕНОГО ВЕЧОРА». Сьогодні він прочитав це вголос одинадцять разів.* |
| До 21:00 | “Pedestrian lane. Don’t stop. Stopping looks like thinking. Deliveries from nine.” · ответ “Moving on.” | «Пішохідна смуга. Не зупиняйтеся. Зупинка схожа на роздуми. Доставки — з дев’ятої.» · відповідь «Іду далі.» |
| 21:00–22:00 | “Slip.” | «Накладна.» |
| 1 · `public_entry`, чип BAN’S SLIP (факт), цена 10 мин; без факта — закрыт: «No delivery slip» | “Held delivery, for collection.” | «Затримана доставка, на видачу.» · без факту: «Немає накладної» |
| 2 · `leave` | “Wrong gate.” | «Не той пост.» |
| Исход прохода | *He reads your slip the way people read the weather. The barrier lifts with a small sigh.* | *Він читає накладну так, як читають прогноз погоди. Шлагбаум піднімається з тихим зітханням.* |
| После 22:00 | “Processing closed at ten. After ten I’m not a door. I’m a wall.” · ответ “Understood.” | «Прийом закрито о десятій. Після десятої я не двері. Я стіна.» · відповідь «Зрозуміло.» |

#### Перехват (портрет `security_hidzu_service`; только два ответа)

| | EN | UK |
| --- | --- | --- |
| Жест | *Her umbrella has a QR code on it. It scans you before she does.* | *На її парасолі QR-код. Він сканує тебе раніше, ніж вона.* |
| Реплика, с ящиком | “Stop. That case belongs to an ongoing verification.” | «Стійте. Цей ящик належить до перевірки, що триває.» |
| Реплика, без ящика | “Stop. Your evening is being verified.” | «Стійте. Ваш вечір перевіряють.» |
| 1 · `talk`, чип STEADY VOICE, 5 мин; второй раз закрыт: «Only works once» | “I’m expected. You can call them and ask.” | «Мене чекають. Можете подзвонити й спитати.» · вдруге: «Двічі не спрацює» |
| 2 · `escape`, 10 мин и +20 Paranoia; второй рывок без Slip Away — справа красным «Capture» / «Затримання» | “Run.” | «Тікати.» |
| 2 · `evade` при Slip Away, чип SLIP AWAY | “Step back into the crowd.” | «Відступити в натовп.» |
| После `talk` | “Go. If I see you again, I’ll have to remember the first time.” | «Ідіть. Якщо побачу вас знову, мені доведеться згадати перший раз.» |
| George после рывка (в доке) | “She’ll remember your face. Talking won’t work twice. Find cover in the next eight seconds.” | «Вона запам’ятає ваше обличчя. Удруге розмова не спрацює. Знайдіть укриття протягом восьми секунд.» |

#### Объекты (голос HIDZU: вежливо, спокойно, страшно)

| Объект · табличка | EN | UK |
| --- | --- | --- |
| Шкафчик · HIDZU · SERVICE LOCKER / HIDZU · СЕРВІСНА ШАФА | “Contents held pending verification. Thank you for your patience.” · пустой: “Locker empty. Discrepancy logged.” | «Вміст утримується до завершення перевірки. Дякуємо за терпіння.» · порожня: «Шафа порожня. Розбіжність зафіксовано.» |
| Шкафчик · ответы | `extract` “Work the latch.” · 6 s; `manifest` “Read the manifest beside it.”; `leave` “Step away.” | «Відкрити засувку.»; «Прочитати накладну поруч.»; «Відійти.» |
| Накладная · LOGISTICS MANIFEST / ЛОГІСТИЧНА НАКЛАДНА | не распознана: “Rows of part numbers. Nothing here says medicine. Nothing here says anything.” · распознана: “Identity-scoring accelerators. Verifier inference modules. Consignee: ESD staging, Cold Iron.” | «Рядки артикулів. Ніде не написано «ліки». Ніде взагалі нічого не написано.» · «Прискорювачі оцінки ідентичності. Модулі інференсу верифікаторів. Одержувач: склад ESD, Cold Iron.» |
| Накладная · ответы | `recognize` чип NAILA’S WARNING или SPOT PATTERNS “Read it properly.”; `study` “Study it.” · 5 мин; `copy` “Copy it.” · 5 мин; `leave` “Leave it.” | «Прочитати уважно.»; «Вивчити.»; «Скопіювати.»; «Залишити.» |
| Терминал камер · LOGISTICS FEED TERMINAL / ТЕРМІНАЛ КАМЕР ЛОГІСТИКИ | до 22:00: “Maintenance window opens at 22:00. Have a verified evening.” · после: “Feed status: nominal. Loop requests are not a supported feature.” | «Вікно обслуговування відкривається о 22:00. Гарного перевіреного вечора.» · «Стан потоку: штатний. Зациклення не є підтримуваною функцією.» |
| Терминал · ответы | `loop` чип TERMINAL CRAFT “Loop the cameras.” · 3 s; закрыт: «Needs Naila’s camera map» / до 22:00 «After 22:00»; `leave` “Step away.” | «Зациклити камери.» · «Потрібна схема Найли» / «Після 22:00»; «Відійти.» |
| Автомат · VENDING MACHINE / АВТОМАТ | “HOT. SWEET. VERIFIED.” · уже пил: “The machine remembers you. It offers you water.” | «ГАРЯЧЕ. СОЛОДКЕ. ПЕРЕВІРЕНЕ.» · «Автомат тебе пам’ятає. Пропонує воду.» |
| Автомат · ответ | `ground` “Drink it slowly.” · 10 мин | «Пити повільно.» |
| Святилище · STREET SHRINE / ВУЛИЧНЕ СВЯТИЛИЩЕ | *Someone has left a ten-yen coin and a HIDZU badge with the photo scratched out.* | *Хтось залишив монету в десять єн і бейдж HIDZU з видряпаним фото.* |
| Святилище · ответ | `ground` “Stand here a while.” · 10 мин | «Постояти тут трохи.» |
| Очередь · TRANSIT SHELTER / ЗУПИНКА | *The queue faces the same way, like a sentence everyone agreed on.* | *Черга дивиться в один бік, як речення, з яким усі погодилися.* |
| Очередь · ответ | `blend` чип BLEND IN “Join the queue.”; закрыт после 22:00: «Queue closed» | «Стати в чергу.» · «Черга розійшлася» |
| Выход · DEPARTURE / ВИХІД | “Once you go, this is the night you restart from.” Под ней — сводка: время и уровень, контакты, способности (данные, как сейчас) | «Щойно вийдеш, з цієї миті почнеться кожна нова спроба.» |
| Выход · ответы | `confirm_departure` “Go.”; `leave` “Not yet.” | «Іти.»; «Ще ні.» |
| Досье, лента | Таблички DOSSIER · KNOWN FACTS / ДОСЬЄ · ВІДОМІ ФАКТИ и CIVIC FEED / МІСЬКА СТРІЧКА; содержимое — данные, как сейчас | — |

#### George (его сцены; обращение на «ви»)

| | EN | UK |
| --- | --- | --- |
| Вступление, заголовок | Tokyo. One evening left. | Токіо. Залишився один вечір. |
| Вступление, 1 | “Your father went into the Cold Iron investigation and didn’t come out. The next lead is in Miami. Lira can get you there if you help her tonight.” | «Ваш батько пішов у розслідування Cold Iron і не повернувся. Наступний слід — у Маямі. Ліра може вас туди переправити, якщо ви допоможете їй сьогодні.» |
| Вступление, 2 | “Your safehouse is the corner building’s street door. Lira waits by the crossing. I can tell you what we know. I can’t open doors.” | «Ваш сховок — вуличні двері кутового будинку. Ліра чекає біля переходу. Я скажу, що ми знаємо. Відчиняти двері я не вмію.» |
| Вступление, подсказка (приглушённо, строка Y1) | Click to move · WASD · E interact · O observe | Клік / WASD — рух · E — дія · O — огляд |
| Вступление · ответ `begin` | “Step outside.” | «Вийти на вулицю.» |
| «Ask George», начало | “Here’s what I know, and what I don’t.” Дальше — текущий шаг и следующее действие (данные, как сейчас) | «Ось що я знаю, а що ні.» |
| «Ask George», конец | “I know where the cameras looked. I don’t know what they inferred.” | «Я знаю, куди дивилися камери. Я не знаю, які висновки вони зробили.» |
| «Ask George» · ответ `leave` | “Thanks, George.” | «Дякую, George.» |

Финал (дебриф, горький финал, конец демо) — пакет V5.

## V4c. Граф диалогов (Астра)

Текст спеки — после V4b. Рамка: граф `Dialogue → Node → Option` как в старой системе (`game/interfaces/types.ts:471-534`) с добавлениями из анализа, раздел 6: у ответа — проверка, эффекты, флаг «один раз»; у узла — варианты реплики по уровню паранойи, погоне и времени; хаб тем, где заданные темы гаснут; устойчивые ID. Выход графа — тот же `Level0DialogueView` из V4a, поэтому окно не меняется. Исправляет повторный пересказ брифинга Лирой.
