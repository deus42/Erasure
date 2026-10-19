# V2. HUD

Статус: черновик спеки, на приёмку Deus. Дата: 2026-10-19, исправлено по независимой рецензии.

Авторитет, по убыванию:

- решения Deus: `docs/slice-bible.md`, разделы 2, 4, 10; план, раздел 10;
- F0: `docs/specs/block-1/F0-core-time-and-paranoia.md`;
- кадры: `frames/HUD-street-2150.html` (EN, 1920×1080), `frames/HUD-moment-2200.html` (EN, 1920×1080), `frames/HUD-street-2150-uk-1280.html` (UK, 1280×720), макет v9 `frames/v9/ui-mockup-v9.html` (только V2c).

Кадры показывают состояние после Y1: паранойя 39 в кадре 22:00 появится, когда Y1 добавит +5 за комендантский час.

V2 делится на три пакета. Каждый — отдельный коммит и отдельный показ Deus:

| Пакет | Что | Зависит от |
| --- | --- | --- |
| V2a | Верх: лента вечера, отсчёт, наблюдение, паранойя, виньетка, большой момент, PA, перемотка для разработки | V1 |
| V2b | Док: карта, протагонист, George с орбом, текущий шаг; цена в сейфхаусе | V2a |
| V2c | Меню и экран персонажа | V2b |

Делает Claude, проверяет Астра, принимает Deus.

## Общие правила для V2a, V2b, V2c

**Токены.** Все цвета — только токены из `src/styles/level0-tokens.css`. В CSS компонентов нет ни одного литерала цвета; проверка — `grep -E '#[0-9a-fA-F]{3,8}\b|rgba?\('` по файлам `src/components/level0/hud/` пуст. V2a добавляет к токенам V1:

| Токен | Значение |
| --- | --- |
| `--ui-bg` | `#07090e` |
| `--ui-glass-cool` | `rgba(10,17,31,.86)` |
| `--ui-glass-step` | `rgba(30,23,14,.82)` |
| `--ui-dock-backing` | `rgba(7,10,16,.92)` |
| `--ui-text-soft` | `#c9cfda` |
| `--ui-blue-text` | `#cfe0f2` |
| `--ui-blue-line` | `rgba(112,150,192,.7)` |
| `--ui-button-line` | `#5a7fae` |
| `--ui-amber-line` | `rgba(212,157,87,.55)` |
| `--ui-danger-text` | `#f2b7b2` |
| `--ui-danger-line` | `rgba(224,72,62,.6)` |
| `--ui-george-line` | `rgba(124,198,216,.6)` |
| `--ui-seg-past` | `rgba(141,151,166,.38)` |
| `--ui-seg-future` | `rgba(141,151,166,.20)` |
| `--ui-seg-now` | `rgba(212,157,87,.35)` |
| `--ui-divider` | `#0b0f17` |
| `--ui-par-track` | `rgba(112,150,192,.18)` |
| `--ui-dim` | `rgba(0,0,0,.66)` |
| `--ui-chip-off` | `rgba(255,255,255,.14)` |
| `--ui-label-bg` | `rgba(9,15,28,.94)` |
| `--ui-band` | `linear-gradient(90deg, rgba(7,9,14,0), rgba(7,9,14,.92) 18%, rgba(7,9,14,.92) 82%, rgba(7,9,14,0))` |
| `--ui-shadow` | `0 calc(var(--hud-u) * 20) calc(var(--hud-u) * 48) rgba(0,0,0,.45)` |
| `--ui-vignette-uneasy`, `--ui-vignette-shaken`, `--ui-vignette-breaking` | Градиенты из F0, раздел 8 |
| `--ui-jp` | `"Hiragino Sans", "Noto Sans JP", "Yu Gothic", sans-serif` |
| `--hud-u` | `min(100vw / 1920, 100vh / 1080)` |

**Шрифты.** `--ui-font`: `"DM Sans", "Onest", sans-serif`; `--ui-mono`: `"DM Mono", "IBM Plex Mono", monospace` (решение Deus 2026-10-19: латиница — DM, кириллица — Onest и IBM Plex Mono). Веса: DM Sans и Onest 400, 500, 600; DM Mono и IBM Plex Mono 400, 500. Вес 650 из v9 читается как 600.

**Масштаб.** Все размеры даны для 1920×1080. В CSS число N пишется `calc(var(--hud-u) * N)`, шрифт — `max(11px, calc(var(--hud-u) * N))`. Рамки 1px не масштабируются.

**Компактный режим.** Когда `--hud-u` < 0,8 (например, 1280×720), на корень `.level0-runtime` ставится класс `is-compact` (пересчёт на `resize`):

- на ленте подписан только текущий отрезок; отметки 21:00, 22:00, 23:30 скрыты;
- колонки ленты — `max-content`, ширина ленты — `max-content`, промежуток 20;
- текст наблюдения — `letter-spacing .06em`;
- в доке скрыты: подсказка шага, «Known places», кнопки George.

Кадр `HUD-street-2150-uk-1280.html` — контракт компактного режима.

**Амбер** (ступень B) — только текущий шаг, время и цена действия: текущий отрезок ленты, отсчёт, точки прогресса, заголовок шага, метка цели шага (V3), цена действия. Нигде больше.

**Владение стилями.** Каждый компонент — свой `.tsx` и свой `.css` в `src/components/level0/hud/`. Общих стилевых файлов на весь HUD нет.

**Язык.** Все строки — EN и UK из таблиц F0 и этой спеки. Другого текста нет. Найла пишется «Найла», как в коде.

**Якоря в коде.** Места в `Level0RuntimeShell.tsx` указаны через `data-testid` и классы: номера строк сдвигаются.

---

## V2a. Верх: время и паранойя

### 1. Цель

Время и паранойя видны всегда, вместе, вверху экрана. Граница этапа — большой момент. Объявления звучат по расписанию F0.

### 2. Кадр-контракт

Верхняя часть всех трёх кадров: меню, лента, паранойя, PA; `HUD-moment-2200.html` целиком для момента.

### 3. Вход

- Коммит V1.
- Верх сейчас: кнопка меню и блок `.level0-runtime__status` в `Level0RuntimeShell.tsx`.
- Баннер наблюдения: `data-testid="level0-observation-overlay"`.
- Слайдер паранойи в доке: `data-testid="level0-paranoia-slider-hud"` и его обёртка `.level0-runtime__meters`.
- Объявления: `Level0StreetMomentBanner.tsx` (очередь 4,5 с по событиям часов) и `game/level0/city/streetMoments.ts`.
- Владельцы паузы: `PauseOwner` (`game/level0/runtime/types.ts`) и список `PAUSE_OWNERS` в `game/level0/runtime/persistence.ts`.
- Уровни паранойи: `deriveLevel0ParanoiaTier` (`rpg/gates.ts`), подписи `LEVEL0_PARANOIA_TIER_COPY` (`components/level0/level0RpgCopy.ts`).
- Действия операции прыгают по времени через `advance()` (`episode/hidzuOperation.ts`) и события часов не передают. Поэтому V2a замечает границы по минутам, а не по событиям.

### 4. Точные значения

**Кнопка меню**: `left 18`, `top 18`, высота 64, отступы 0/18, промежуток 22. «Menu» / «Меню» (12px DM Mono 500, `.14em`, верхний регистр, `--ui-text`) и клавиша «Esc».

**Лента времени** (`Level0TimeBar`): по центру, `top 18`. Колонки 150 / 760 / 176, промежуток 30, отступы 16/26.

| Элемент | Значение |
| --- | --- |
| Часы | `HH:MM`, DM Mono 500 46px, `.02em` |
| Наблюдение | Под часами: глаз 16×16 `--ui-blue`; текст 12px DM Mono 500, `.14em`, верхний регистр, `--ui-muted` |
| Дорожка | Высота 64. Отрезки: `top 24`, высота 12, ширина пропорциональна минутам (150, 60, 90, 30 из 330), правая граница 2px `--ui-divider` |
| Подписи отрезков | Над отрезком, слева, `bottom 18`, 12px DM Mono 500, `.08em`, верхний регистр |
| Прошедший / текущий / будущий отрезок | `--ui-seg-past` / `--ui-seg-now` + `inset 0 0 0 1px var(--ui-amber)` / `--ui-seg-future`; подпись текущего — `--ui-amber`, остальных — `--ui-muted` |
| Метка «сейчас» | 3×28, `top 16`, `--ui-text`, радиус 2 |
| Отметки | 18:30 — от левого края дорожки; 21:00, 22:00, 23:30 — по центру точки; 24:00 — до правого края, `--ui-danger`. `top 44`, 12px DM Mono 400 `--ui-muted` |
| Отсчёт | Слева рамка 1px `--ui-line`, отступ 24. Подпись 13px DM Mono 500, `.12em`, верхний регистр, `--ui-muted`. Значение DM Sans 600 40px `--ui-amber` |
| Пульс | При N ≤ 10: точка 8×8 `--ui-amber` справа сверху, `opacity 1 → .35 → 1`, 1000 мс. При `prefers-reduced-motion` — без анимации |
| Этап 4 | Подпись «Route closes in» / «Звірка через», значение `--ui-danger` |

| Наблюдение (`run.surveillance`) | EN | UK |
| --- | --- | --- |
| `clear`, не под прямым наблюдением | Unobserved | Не помічено |
| `clear`, `directlyObserved` | Watched | Під наглядом |
| `suspicious` | Suspicious | Підозра |
| `pursuit` (глаз и текст `--ui-danger`) | Pursuit | Погоня |

| Следующая граница | Подпись EN | Подпись UK |
| --- | --- | --- |
| 21:00 | Deliveries in | Доставки через |
| 22:00 | Curfew in | Комендантська через |
| 23:30 | Last train in | Потяг через |
| 24:00 | Route closes in | Звірка через |

Значение: «{N} min» / «{N} хв», N — игровые минуты до границы, округление вверх. Подписи отрезков — F0, раздел 6.

**Панель паранойи** (`Level0ParanoiaPanel`): `right 18`, `top 18`, ширина 300, отступы 16/18, промежуток 9.

| Элемент | Значение |
| --- | --- |
| Заголовок | «Paranoia» / «Параноя», 12px DM Mono 500, `.14em`, верхний регистр, `--ui-blue` |
| Уровень | Справа в шапке: `LEVEL0_PARANOIA_TIER_COPY`, DM Sans 600 15px `--ui-text`. Числа паранойи нет (`GDR-UI-005`: интерфейс не печатает значение) |
| Шкала | Непрерывная, положение = точное значение `run.paranoia`. Высота 8, радиус 4, фон `--ui-par-track`, заливка `--ui-blue` |
| Отметки | 40, 70, 90%: 1×16, `top -4`, `--ui-muted` |
| Подсказка | 12px DM Mono 400 `--ui-muted`. Calm: «Uneasy at 40» / «Тривога з 40». Uneasy: «Shaken at 70» / «Похитнутий стан з 70». Shaken: «Breaking at 90» / «На межі з 90». Breaking: «Breakdown at 100» / «Зрив на 100» |
| Погоня | Рамка панели `--ui-danger-line` |

Шкала — `role="meter"` с `aria-valuenow`, как сейчас.

**Виньетка** (`Level0ParanoiaVignette`): слой поверх холста, под HUD, `pointer-events: none`, `transition: background .5s`. Фон по уровню — токены `--ui-vignette-*`. Пульс погони — F0, раздел 8.

**Объявления PA** (`Level0StreetMomentBanner` перестилизуется): `left 18`, `bottom 200`, ширина 780, отступы 12/16, промежуток 6/14, рамка `--ui-blue-line`. «PA» 12px DM Mono `--ui-blue`. Строка на языке игры 16px `--ui-blue-text`. Японская 13px `--ui-jp` `--ui-muted`. Видно 6000 мс.

Тексты и правила очереди — F0, раздел 6. Подписи звука окружения («♪») в этом компоненте не меняются.

**Данные этапов** — в `game/level0/city/streetMoments.ts`, рядом с существующими:

| Константа | Содержимое |
| --- | --- |
| `LEVEL0_EVENING_STAGES` | Четыре этапа F0: id, начало, конец, подписи EN/UK |
| `LEVEL0_STAGE_MOMENTS` | 21:00, 22:00, 23:30: название EN/UK, японская строка, чипы с цветом и условием (F0, раздел 5) |
| `LEVEL0_PA_SCHEDULE` | 10 объявлений F0: минута, EN, UK, JA |
| `LEVEL0_GEORGE_STAGE_LINES` | Строки George F0: минута, условие, EN, UK (использует V2b) |
| `crossedSince(previousMinute, minute)` | Чистая функция: моменты, одно объявление и одна строка George по правилам F0 |

`LEVEL0_STREET_MOMENTS`, `StreetMomentId`, `processedBoundaryIds` и формат сохранения не меняются.

**Обнаружение границ.** Хук `useEveningCrossings(run)` в Shell хранит последнюю увиденную минуту в `ref`. На каждое изменение `run.worldClock.currentMinute` вызывает `crossedSince` и раздаёт результат моменту, PA и George. При New Game, Continue и рестарте последняя минута = текущая.

**Большой момент** (`Level0StageMoment`): таймлайн, очередь и перехват клавиш — F0, раздел 5. Вид:

| Элемент | Значение |
| --- | --- |
| Затемнение | Слой `--ui-dim` поверх холста, под HUD |
| Полоса | Во всю ширину, по центру. Отступы 46/40/30, промежуток 14, фон `--ui-band`, рамки сверху и снизу 1px `--ui-line` |
| Время | DM Mono 500 120px |
| Название | DM Sans 600 40px, `.3em`, верхний регистр, `--ui-blue` |
| Японская строка | 22px `--ui-jp`, `.1em`, `--ui-muted` |
| Чипы | DM Sans 500 16px, отступы 10/14, радиус 5, рамка 1px. Обычный: `--ui-line` / `--ui-text-soft`. Синий: `--ui-blue-line` / `--ui-blue-text`. Красный: `--ui-danger-line` / `--ui-danger-text` |
| Подсказка | «Any key — continue» / «Будь-яка клавіша — далі», 12px DM Mono 500, `.14em`, верхний регистр, `--ui-muted` |

**Пауза `stage`.** Добавить `'stage'` в `PauseOwner` и в `PAUSE_OWNERS`. Редьюсеры `level0StageMomentOpened(id)` и `level0StageMomentClosed()`. При декодировании сохранения `stage` убирается из `pauseOwners`: после загрузки момента нет, и пауза не должна остаться.

**Баннер наблюдения**: под лентой, по центру, `top 132`, стекло, текст 12px DM Mono `--ui-text`. Кнопки «Dossier» / «Досьє» и «Ask George» / «Запитати George» без изменений.

**Перемотка для разработки.** `window.__level0Dev = { jumpTo(hhmm: string) }` в `src/game/level0/dev/level0DevClock.ts`.

- Включается только при `import.meta.env.DEV`.
- Редьюсер `level0DevClockJumped({ minutes })` вызывает `jumpWorldClockMinutes`.
- Перемотка тихая: после неё последняя увиденная минута = новая, моментов, PA и строк George нет.
- Цель раньше или равна текущей минуте — ничего не делать, `console.warn`.
- Проверка «нет в продакшне»: `yarn build && ! grep -rq __level0Dev dist/`.

### 5. Шаги

1. Перемотка и проверка продакшна.
2. Данные этапов и `crossedSince` в `streetMoments.ts`; тесты на прыжки 18:30→21:49, 21:45→22:15, 21:49→21:50, 23:25→23:45.
3. Пауза `stage`, редьюсеры, `PAUSE_OWNERS`, снятие `stage` при загрузке; тест сохранения с `stage`.
4. `Level0TimeBar` вместо `.level0-runtime__status`; тесты подписей для 18:30, 21:50, 22:00, 23:45 на EN и UK.
5. `Level0ParanoiaPanel` и `Level0ParanoiaVignette`; убрать `.level0-runtime__meters` из дока (способности остаются до V2b).
6. Перестилизация PA на `LEVEL0_PA_SCHEDULE`.
7. `useEveningCrossings` и `Level0StageMoment`: таймлайн, очередь, перехват клавиш.
8. Баннер наблюдения, компактный режим.
9. Живая проверка и кадры.

### 6. Разрешённые файлы

- Новые: `src/components/level0/hud/Level0TimeBar.tsx`, `.css`; `Level0ParanoiaPanel.tsx`, `.css`; `Level0ParanoiaVignette.tsx`, `.css`; `Level0StageMoment.tsx`, `.css`; `useEveningCrossings.ts`; `src/game/level0/dev/level0DevClock.ts`; тесты в `src/components/level0/hud/__tests__/`, `src/game/level0/dev/__tests__/`, `src/game/level0/city/__tests__/`.
- Изменяемые:
  - `Level0RuntimeShell.tsx` — монтаж, хук, удаление старого статуса и `.level0-runtime__meters`;
  - `Level0RuntimeShell.css` — удаление их правил;
  - `Level0StreetMomentBanner.tsx`, `.css`;
  - `game/level0/city/streetMoments.ts` — только новые константы и функция;
  - `game/level0/runtime/types.ts` — только `'stage'`;
  - `game/level0/runtime/persistence.ts` — только `'stage'` в `PAUSE_OWNERS` и снятие при декодировании;
  - `store/level0RuntimeSlice.ts` — только три редьюсера;
  - `src/styles/level0-tokens.css` — только токены из общей таблицы.
- Тесты, которые сломаются из-за новых подписей: обновить ожидания, логику тестов не менять. Список — в отчёте.

### 7. Заморожено

`HidzuEpisodeScene.ts`, весь `game/level0/episode/`, `game/level0/rpg/`, `worldClock.ts`, `public/`, Библия, окно диалога, док (V2b). Проверка: `git diff --stat` против раздела 6.

### 8. Не делать

- Не менять правила: цифры паранойи, источники, длительности этапов (это Y1).
- Не добавлять звук (это A1).
- Не трогать док, метки в мире, меню, экран персонажа.
- Не писать текстов сверх таблиц F0 и V2.

### 9. Стоп и спроси

- В компактном режиме что-то пересекается или обрезается, хотя кадр `HUD-street-2150-uk-1280.html` показывает, что всё помещается.
- Тест или наблюдатель плейтеста (`level0PlaytestObserverV2`, `level0AgentBridge`) завязан на старый текст объявлений.
- Пауза `stage` ломает чужую логику паузы.
- Нужен файл вне раздела 6.

### 10. Вопросы и ответы

| # | Вопрос | Ответ |
| --- | --- | --- |
| 1 | Паранойя переезжает из дока в панель справа вверху | Да (Deus утвердил F0, раздел 11, 2026-10-19) |
| 2 | До Y1 чип «+5 Paranoia» показывается, а паранойя не растёт | Да, временный разрыв; закрывает Y1 |
| 3 | Кириллический запасной шрифт | Onest и IBM Plex Mono (Deus, 2026-10-19) |

### 11. Приёмка

`yarn dev`, окно 1920×1080:

1. New Game → улица. 18:30, отрезок Evening амбером, «Deliveries in 150 min». Шкала паранойи пустая, Calm, «Uneasy at 40»; числа нет.
2. `__level0Dev.jumpTo('21:49')`: ничего не всплывает. Через 2 с — PA 21:50 синим с японской строкой; отсчёт «Curfew in 10 min» пульсирует.
3. В 22:00 — момент Curfew. Нажать E через 1 с — ничего. После подсказки нажать Esc — момент закрывается, меню не открывается. Затем PA 22:00.
4. `jumpTo('21:40')`, зайти в сейфхаус, «Wait 30m» (21:40 → 22:10). После закрытия подтверждения — момент Curfew без чипа «+5»; из объявлений — только 22:00.
5. `jumpTo('23:45')`: «Route closes in 15 min» красным, моментов нет.
6. В 22:05 Esc → меню → Continue: момент не повторяется, игра не стоит на паузе.
7. Кадры бок о бок: `HUD-street-2150.html` и `HUD-moment-2200.html` при 1920×1080 EN; `HUD-street-2150-uk-1280.html` при 1280×720 UK.

Проверки: `yarn lint`, `yarn build`, `! grep -rq __level0Dev dist/`, `yarn test --runInBand`, `yarn test --coverage --runInBand` (больше 80%).

---

## V2b. Док

### 1. Цель

Док как в кадре: карта известных мест, протагонист, George с орбом, текущий шаг с прогрессом. Читается при 1280×720.

### 2. Кадр-контракт

Нижняя часть всех трёх кадров.

### 3. Вход

- Коммит V2a.
- Док сейчас: `section.level0-runtime__dock` в `Level0RuntimeShell.tsx`, четыре полосы, текст 7–10px.
- Сцена меряет высоту `.level0-runtime__dock` и ставит высоту камеры «высота окна минус док» (`HidzuEpisodeScene.ts`, `resize()`).
- Известные места: `operationKnownMarkers(run, uk)` (`episode/hidzuKnowledge.ts`), мировые координаты.
- Проекция: `public/environment/hidzu-accepted/manifest.json` (`origin`, `axisX`, `axisY`).

### 4. Точные значения

**Обёртка дока** — элемент с классом `level0-runtime__dock`, высота 186, на всю ширину, у нижнего края. Фон `--ui-dock-backing`, верхняя рамка 1px `--ui-line`. Мир под доком не виден: камера кончается над обёрткой. При 1920×1080 высота камеры — 894.

**Док** внутри обёртки: `left 14`, `right 14`, `bottom 12`, высота 162. Колонки 24fr / 25fr / 27fr / 24fr, промежуток 12.

**Полоса**: стекло `--ui-glass` без тени, рамка `--ui-line`, радиус 10, отступы 14/18, строки «шапка» и «тело», промежуток 9.

| Полоса | Фон | Верхняя рамка | Шапка слева | Шапка справа | Тело |
| --- | --- | --- | --- | --- | --- |
| Карта | `--ui-glass-cool` | `--ui-line` | «Map» / «Мапа» | «Known places» / «Відомі місця», 13px `--ui-muted` | Схема |
| Протагонист | `--ui-glass` | `--ui-line` | «Protagonist» / «Протагоніст» | Кнопка «Character» / «Персонаж» + клавиша C | Имя прикрытия DM Sans 600 20px; способности |
| George | `--ui-glass-cool` | `--ui-george-line` | «George», `--ui-george` | Наблюдение: точка 7px и текст 12px DM Mono `.1em` `--ui-blue` (погоня — `--ui-danger`); тексты — таблица наблюдения V2a | Орб 46 и строка; кнопки |
| Текущий шаг | `--ui-glass-step` | `--ui-amber-line` | «Current step» / «Поточний крок» | Пять точек и «{n} / 5» | Заголовок; подсказка; кнопки сейфхауса |

**Схема** (`Level0DockMap`): SVG, `viewBox` — фиксированная рамка в пикселях картинки квартала: `275 418 1064 382`; `preserveAspectRatio="xMidYMid meet"`; высота 108. Проекция мировых координат — формула сцены через `origin`, `axisX`, `axisY` манифеста.

| Что | Как | Размер на экране |
| --- | --- | --- |
| Места | Из `operationKnownMarkers`: `safehouse`, `lira`, `naila`, `brant`, `hidzu`, `camera-terminal` и известные камеры (`GDR-UI-003`). Укрытия не показываются | — |
| Известная камера | Треугольник `--ui-muted`, вершиной вверх | Сторона 6 CSS px |
| Точное место | Круг `--ui-text` | Радиус 3 CSS px |
| Цель текущего шага | Круг `--ui-amber` | Радиус 3 CSS px |
| Неточное место | Пунктирный круг `--ui-muted` | Радиус 10 CSS px, линия 1,5 |
| Подпись | Справа сверху от точки, DM Mono `--ui-muted` | 11 CSS px |
| Герой | Кольцо `--ui-text` | Радиус 4 CSS px, линия 1,5 |

Других фигур нет: ни зданий, ни маршрутов, ни стрелок, ни укрытий. Размеры в единицах `viewBox` считаются как «CSS-пиксели / масштаб схемы».

**Способности**: до трёх (`heldAbilityIds.slice(0, 3)`). Горит: точка 7px `--ui-blue`, текст `--ui-text`. Погасла: пустая точка с рамкой `--ui-muted`, текст `--ui-muted`, `title` — причина из `resolveLevel0AbilityState`. 12px DM Mono 500, `.06em`, верхний регистр. Подписи — `LEVEL0_ABILITY_COPY`.

**George**: орб 46×46 — SVG `orb` из v9, цвет `--ui-george`; при погоне — пульс `drop-shadow(0 0 6px var(--ui-george-line))`, 1,6 с. Строка 15px, слева рамка 2px `--ui-george-line`, отступ 10. Выбор строки:

1. строка этапа из `useEveningCrossings` (F0, раздел 6: 10 игровых минут, одна за прыжок, на Shaken и выше — только первое предложение);
2. иначе — `feedbackCopy`, как сейчас.

Кнопки: «What do I know?» / «Що я знаю?» → досье (`openHidzuOperation('dossier')`); «Observe» / «Спостерігати» + O → `toggleObservation`. Кнопка «Interact» из дока уходит; взаимодействие — E и клик.

**Текущий шаг** — чистая функция `currentStep(run, uk)` в `src/game/level0/episode/currentStep.ts`. Возвращает номер (1–5), заголовок, подсказку и id целей. V3 берёт из неё цель для амберной метки. `{courier}` / `{courierGen}` — F0, раздел 5. Минута — `run.worldClock.currentMinute`.

| № | Условие | Заголовок EN | Заголовок UK | Подсказка EN | Подсказка UK | Цели |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | Задание не принято | Meet Lira at the crossing | Зустріньте Ліру біля переходу | She waits by the lamp at the crossing. Walk close and press E. | Вона чекає біля ліхтаря на переході. Підійдіть і натисніть E. | lira |
| 2 | Принято, ни курьер, ни Найла не пройдены, до 21:30 | Find a way in: {courier} or Naila | Знайдіть шлях: {courier} або Найла | {courier} knows the deliveries. Naila knows the cameras. | {courier} знає доставки. Найла знає камери. | brant, naila |
| 2 | То же, 21:30–22:00 | Talk to Naila before she leaves at 22:00 | Поговоріть із Найлою до 22:00 | She knows their cameras. Without her there is no way in tonight. | Вона знає їхні камери. Без неї сьогодні шляху всередину немає. | naila |
| 2 | То же, с 22:00 | No way in tonight | Сьогодні шляху всередину немає | Neither contact is left. The route closes at midnight. | Жодного контакту не лишилося. Маршрут закриється опівночі. | — |
| 3 | Контакт пройден, отправления не было | Depart from the safehouse | Вирушайте зі сховку | Rest or research first, or leave now. Departure is your restart point. | Спершу відпочиньте чи дослідіть — або йдіть одразу. Вихід — ваша точка перезапуску. | safehouse |
| 3 | Отправление было, кейса нет, курьер пройден, до 22:00 | Pass the gate check before 22:00 | Пройдіть перевірку на посту до 22:00 | Use {courier}'s delivery protocol at the gate. | Скористайтеся протоколом доставки {courierGen} на посту. | gate |
| 3 | То же, Найла пройдена, с 22:00 | Get in through the service side | Пройдіть зі службового боку | Naila's camera map shows the gap behind the screen. | Схема камер Найли показує щілину за екраном. | hidzu |
| 3 | То же, пройдена только Найла, до 22:00 | Wait for curfew, then use the service side | Дочекайтеся комендантської, потім — службовий бік | The service door opens at 22:00. | Службові двері відкриються о 22:00. | — |
| 3 | То же, пройден только курьер, с 22:00 | The gate is closed. No way in tonight | Пост зачинено. Сьогодні шляху немає | Public processing ended at 22:00. | Публічна перевірка скінчилася о 22:00. | — |
| 4 | Кейс у героя, лекарства не сданы | Bring the case to Lira | Віднесіть кейс Лірі | Stay out of sight on the way back. | Тримайтеся поза увагою дорогою назад. | lira |
| 5 | Лекарства сданы, маршрут не подтверждён | Validate the route before midnight | Підтвердьте маршрут до півночі | At the safehouse terminal. | На терміналі в сховку. | safehouse |

Строки читаются сверху вниз, срабатывает первая подходящая. Если пройдены оба контакта: до 22:00 — строка «курьер пройден», с 22:00 — строка «Найла пройдена».

Точки: пройденные и текущая — `--ui-amber`, будущие — `--ui-chip-off`. Точка 14×4, радиус 2, промежуток 4. «{n} / 5» 11px DM Mono `--ui-muted`. Заголовок DM Sans 600 19px `--ui-amber`. Подсказка 13px `--ui-muted`.

**Сейфхаус.** Кнопки отдыха, ожидания и исследований — в полосе шага, как сейчас, в стиле `.btn`. Подпись — по формату цены F0, раздел 6: «Rest · 30 min → 21:40» / «Відпочити · 30 хв → 21:40». Тот же формат — в подтверждении `data-testid="safehouse-confirmation"`.

### 5. Шаги

1. `currentStep` и тесты на каждую строку таблицы, EN и UK.
2. Компоненты `Level0Dock`, `Level0DockMap`, `Level0DockProtagonist`, `Level0DockGeorge`, `GeorgeOrb`, `Level0DockStep`.
3. Выбор строки George: тесты на строки F0, правило «одна за прыжок», правило Shaken.
4. Замена старого дока; цена в сейфхаусе и в подтверждении.
5. Проверка камеры: при 1920×1080 `__level0Scene.cameras.main.height === 894`.
6. Живая проверка и кадры.

### 6. Разрешённые файлы

- Новые: `src/components/level0/hud/Level0Dock*.tsx` и `.css`, `GeorgeOrb.tsx`, `src/game/level0/episode/currentStep.ts`, тесты в `src/components/level0/hud/__tests__/` и `src/game/level0/episode/__tests__/currentStep.test.ts`.
- Изменяемые: `Level0RuntimeShell.tsx` (замена дока, цена в подтверждении сейфхауса), `Level0RuntimeShell.css` (удаление правил старого дока).

### 7. Заморожено

Всё из V2a и компоненты V2a. Сцена Phaser не меняется: она уже меряет `.level0-runtime__dock`.

### 8. Не делать

- Не возвращать старые `MiniMap` и `GeorgeAssistant` из `components/ui/`: они завязаны на старый стор. Брать только вид.
- Не добавлять на карту маршруты и здания.
- Не писать строк George и шагов сверх таблиц.

### 9. Стоп и спроси

- Высота камеры при 1920×1080 не 894.
- Строку шага нельзя вывести из текущего состояния без изменения логики.
- При 1280×720 что-то обрезается сверх правил компактного режима.

### 10. Вопросы и ответы

| # | Вопрос | Ответ |
| --- | --- | --- |
| 1 | Высота дока 186 из 1080 (17,2%) | Внесено в `GDR-UI-008`; Deus подтверждает на дифе D0 |
| 2 | Кнопка «Interact» уходит из дока | Предложение из v9. Открыт |
| 3 | Под доком мир не виден (в v9 была размытая копия мира) | Тёмное стекло, мира нет (Deus, 2026-10-19) |

### 11. Приёмка

1. New Game → улица. Карта: Сховок/Safehouse, Lira, герой; шаг 1/5 «Meet Lira at the crossing»; Lira на карте амбером.
2. Принять задание: шаг 2/5 «Find a way in…».
3. `jumpTo('21:29')`, дождаться 21:30: шаг «Talk to Naila…», строка George про уход курьера.
4. Пройти Найлу, вернуться в сейфхаус: шаг 3/5 «Depart from the safehouse»; кнопка «Rest · 30 min → …».
5. Начать погоню: статус George красный, орб пульсирует.
6. `__level0Scene.cameras.main.height` = 894 при 1920×1080.
7. Кадры бок о бок при 1920×1080 EN и 1280×720 UK.

Проверки — как в V2a.

---

## V2c. Меню и экран персонажа

### 1. Цель

Меню и экран персонажа — структура мая, вид v9 в палитре V1. Без уголков-видоискателей.

### 2. Кадр-контракт

Макет v9 `frames/v9/ui-mockup-v9.html`, разделы «Главное меню» и «Character screen». Перед сравнением: очистить `localStorage` ключ `getaway-ui-mock-v9`, выбрать «Предложение», «Спокойно», орб циан, стекло, DM. Замены:

| В v9 | В игре |
| --- | --- |
| `--tech #5b86c9`, `--fill #5b86c9` | `--ui-blue` |
| `--btn-primary #4c7cc8` | `--ui-button` |
| `--panel rgba(13,20,34,.82)` | `--ui-glass` |
| `--line rgba(70,98,145,.55)` | `--ui-line` |
| `--muted #8b96a9` | `--ui-muted` |
| Амбер на способностях и исследованиях | `--ui-blue`; амбер — только время |
| Затемнённый мир за меню | Фон `--ui-bg`: в меню игра не смонтирована, мира нет |
| Заголовок листа «Operative profile» | «Profile» / «Профіль»: слово Operative запрещено Plot Bible |
| Тексты исследований («Spend the fact and 20 world minutes») | Текст из данных (`LEVEL0_RESEARCH_COPY`) |

### 3. Вход

- Коммит V2b.
- Меню сейчас: ветка меню в `Level0RuntimeShell.tsx` (кнопки New/Continue/Restart/Bible/язык), Georgia, палитра `--l0-*`.
- Экран персонажа: `Level0CharacterPanel.tsx`, `.css`.
- Автосейв: `readLevel0Autosave(storage)` (`game/level0/runtime/persistence.ts`).

### 4. Точные значения

**Меню** (`Level0MainMenu`): фон `--ui-bg`. Карточка по центру, `top 46%`, ширина 600, отступы 44/48/32, промежуток 14, всё по центру.

| Элемент | EN | UK | Вид |
| --- | --- | --- | --- |
| Орб | — | — | 76×76, `--ui-george` |
| Надзаголовок | The Getaway · Level 0 | The Getaway · Рівень 0 | 12px DM Mono `--ui-blue` |
| Заголовок | Tokyo Escape | Tokyo Escape | DM Sans 600 60px, высота строки .95 |
| Подзаголовок | One evening. One district. Medicine for Lira, a way out for you. | Один вечір. Один квартал. Ліки для Ліри, вихід для тебе. | 15px `--ui-muted`, ширина до 420 |
| Новая игра | New game | Нова гра | `--ui-button`, отступы 15/18, 15px |
| Продолжить | Continue · {HH:MM} · {cover} | Продовжити · {HH:MM} · {cover} | Время и прикрытие — из `readLevel0Autosave`; без сохранения кнопка скрыта |
| Перезапуск | Restart from departure · {HH:MM} | Заново з виходу · {HH:MM} | Только при сохранённой попытке; время — время отправления (`GDR-SAFE-002`) |
| Библия | Game Design Bible · F1 | Біблія ігрового дизайну · F1 | — |
| Язык | Language: EN | Мова: УК | Переключает язык, как сейчас кнопка «УКР»/«ENG» |
| Низ | EN · УК слева; Alpha · Level 0 справа | EN · УК; Альфа · Рівень 0 | 12px DM Mono `--ui-muted` |
| Объявление | HIDZU civic notice · Curfew begins at 22:00. Unregistered presence after curfew is reviewed for your safety. | Громадське повідомлення HIDZU · Комендантська година починається о 22:00. Незареєстровану присутність після неї перевіряють заради вашої безпеки. | `bottom 34`, ширина 1180, отступы 12/22; подпись `--ui-george`, текст 13px `--ui-muted` |

**Экран персонажа** (`Level0CharacterPanel` перестилизуется): лист `left 150`, `right 150`, `top 70`, `bottom 70`, отступы 30/34. Шапка: «Profile» / «Профіль», DM Sans 600 32px, `.08em`, верхний регистр; кнопки «Profile» / «Профіль», «Dossier» / «Досьє», «Close» / «Закрити» + Esc. Тело: колонки 560 / остальное, промежуток 22.

| Колонка | Карточки |
| --- | --- |
| Левая | Портрет 140 + прикрытие 28px + описание; паранойя со шкалой и подписями уровней на 0 / 40 / 70 / 90% (`LEVEL0_PARANOIA_TIER_COPY`); известные факты с источником |
| Правая | Вкладки «Abilities» / «Здібності», «Research» / «Дослідження», «Facts» / «Факти»; карточки способностей 2 в ряд: название DM Sans 600 17px; тег 11px DM Mono `.12em` |

| Тег | EN | UK | Цвет |
| --- | --- | --- | --- |
| Горит, хрупкая | Lit · fragile | Активна · крихка | `--ui-blue` |
| Горит, закалённая | Lit · hardened | Активна · стійка | `--ui-blue` |
| Погасла | Locked · {reason} | Згасла · {reason} | `--ui-muted` |
| Нет | Not held | Немає | `--ui-muted` |

`{reason}` — подпись уровня, на котором способность гаснет. Данные — как сейчас; новых полей нет.

### 5. Шаги

1. `Level0MainMenu` вместо разметки меню в Shell.
2. Перестилизация `Level0CharacterPanel`.
3. Живая проверка и кадры.

### 6. Разрешённые файлы

Новые: `src/components/level0/hud/Level0MainMenu.tsx`, `.css`, тесты. Изменяемые: `Level0RuntimeShell.tsx` (замена разметки меню), `Level0RuntimeShell.css` (удаление правил меню), `Level0CharacterPanel.tsx`, `.css`.

### 7. Заморожено

Всё из V2a и V2b. Выбор прикрытия (`Level0CoverSelect`) — не в этом пакете.

### 8. Не делать

- Никаких уголков, видоискателей, бирюзы.
- Не добавлять настройки звука и размера текста.
- Не менять данные экрана персонажа.

### 9. Стоп и спроси

- Кнопке из таблицы нечего делать в текущем коде.
- Текст не помещается в карточку при 1280×720.

### 10. Вопросы и ответы

| # | Вопрос | Ответ |
| --- | --- | --- |
| 1 | Выбор прикрытия переделывать вместе с меню? | Открыт. Предложение: отдельным пакетом после V2c |

### 11. Приёмка

1. Запуск → меню как в v9 с заменами из раздела 2.
2. New Game → улица. Esc → меню. Continue → улица; на кнопке время и прикрытие из сохранения.
3. C → экран персонажа. Паранойя, способности, факты совпадают с HUD.
4. Переключить язык: всё на UK, кириллица — Onest и IBM Plex Mono.
5. Кадры бок о бок с v9 при 1920×1080 и 1280×720.

Проверки — как в V2a.
