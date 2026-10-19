"""Builds the Block 1 contract frames. Run from the repo root:
  python3 docs/specs/block-1/tools/frames_gen.py
Change frames by editing this script and rebuilding, never by hand."""
import json, sys
from pathlib import Path
ROOT = Path(__file__).resolve().parents[4]
OUT = str(ROOT / "docs/specs/block-1/frames")
M = json.load(open(ROOT / "the-getaway/public/environment/hidzu-accepted/manifest.json"))
o, ax, ay = M['origin'], M['axisX'], M['axisY']
def P(x, y):
    return (o['x'] + (ax['x']-o['x'])*x + (ay['x']-o['x'])*y, o['y'] + (ax['y']-o['y'])*x + (ay['y']-o['y'])*y)
ANCH = {'safehouse': (0, 0), 'lira': (-2.5, .8), 'naila': (-4.33407, -4.01563), 'brant': (-7.59873, 3.52697),
        'gate': (-2.41887, 13.11089), 'hidzu': (1, 15), 'terminal': (4.2, 7)}
pts = {k: P(*v) for k, v in ANCH.items()}
xs = [p[0] for p in pts.values()]; ys = [p[1] for p in pts.values()]
MAP = (min(xs)-90, min(ys)-50, max(xs)+90, max(ys)+50)   # fixed crop in plate px
MAP = tuple(round(v) for v in MAP)

ORB = '<svg class="orb" viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="32" fill="#0c1018"/><path d="M32 16 L46 24 L32 32 L18 24 Z" fill="rgba(255,255,255,.10)"/><circle cx="32" cy="32" r="10" fill="none" stroke="var(--ui-george)" stroke-width="2.5"/><circle cx="32" cy="32" r="6" fill="none" stroke="var(--ui-george)" stroke-width="1.5"/><path d="M32 22 V26 M32 38 V42 M22 32 H26 M38 32 H42" stroke="var(--ui-george)" stroke-width="2" stroke-linecap="round"/><circle cx="32" cy="32" r="2" fill="var(--ui-george)"/></svg>'
EYE = '<svg class="eye" viewBox="0 0 24 24" aria-hidden="true"><path d="M2 12 C5 6.5 9 4 12 4 C15 4 19 6.5 22 12 C19 17.5 15 20 12 20 C9 20 5 17.5 2 12 Z" fill="none" stroke="currentColor" stroke-width="1.7"/><circle cx="12" cy="12" r="3.3" fill="currentColor"/></svg>'
CHEV = '<svg viewBox="0 0 18 12" aria-hidden="true"><path d="M1 1 L9 10 L17 1" fill="none" stroke="var(--ui-amber)" stroke-width="2.4" stroke-linejoin="round"/></svg>'

TOKENS = '''
  --ui-bg: #07090e; --ui-glass: rgba(15,21,31,.84); --ui-glass-cool: rgba(10,17,31,.86); --ui-glass-step: rgba(30,23,14,.82);
  --ui-dock-backing: rgba(7,10,16,.92); --ui-line: rgba(81,118,151,.45); --ui-text: #e6e9ef; --ui-text-soft: #c9cfda; --ui-muted: #8d97a6;
  --ui-blue: #7096c0; --ui-blue-text: #cfe0f2; --ui-blue-line: rgba(112,150,192,.7); --ui-button: #41648f; --ui-button-line: #5a7fae;
  --ui-amber: #d49d57; --ui-amber-line: rgba(212,157,87,.55); --ui-danger: #e0483e; --ui-danger-text: #f2b7b2; --ui-danger-line: rgba(224,72,62,.6);
  --ui-george: #7cc6d8; --ui-george-line: rgba(124,198,216,.6);
  --ui-seg-past: rgba(141,151,166,.38); --ui-seg-future: rgba(141,151,166,.20); --ui-seg-now: rgba(212,157,87,.35); --ui-divider: #0b0f17;
  --ui-par-track: rgba(112,150,192,.18); --ui-dim: rgba(0,0,0,.66); --ui-chip-off: rgba(255,255,255,.14); --ui-label-bg: rgba(9,15,28,.94);
  --ui-band: linear-gradient(90deg, rgba(7,9,14,0), rgba(7,9,14,.92) 18%, rgba(7,9,14,.92) 82%, rgba(7,9,14,0));
  --ui-shadow: 0 calc(var(--u) * 20) calc(var(--u) * 48) rgba(0,0,0,.45);
  --ui-font: "DM Sans", "Onest", -apple-system, "Helvetica Neue", Arial, sans-serif;
  --ui-mono: "DM Mono", "IBM Plex Mono", ui-monospace, Menlo, monospace;
  --ui-jp: "Hiragino Sans", "Noto Sans JP", "Yu Gothic", sans-serif;
'''
CSS = '''
* { box-sizing: border-box; }
html, body { margin: 0; background: #000; }
.frame { position: relative; width: calc(var(--u) * 1920); height: calc(var(--u) * 1080); overflow: hidden; font-family: var(--ui-font); color: var(--ui-text); }
.world { position: absolute; left: 0; top: 0; width: calc(var(--u) * 1920); height: calc(var(--u) * 1080); }
.panel { background: var(--ui-glass); border: 1px solid var(--ui-line); border-radius: calc(var(--u) * 10); backdrop-filter: blur(calc(var(--u) * 10)); -webkit-backdrop-filter: blur(calc(var(--u) * 10)); box-shadow: var(--ui-shadow); }
.cap { font: 500 max(11px, calc(var(--u) * 12))/1.15 var(--ui-mono); letter-spacing: .14em; text-transform: uppercase; color: var(--ui-muted); }
.key { font: 500 max(11px, calc(var(--u) * 11))/1 var(--ui-mono); color: var(--ui-muted); border: 1px solid var(--ui-line); border-radius: 4px; padding: calc(var(--u) * 3) calc(var(--u) * 5); }
.btn { display: inline-flex; align-items: center; gap: calc(var(--u) * 8); font: 500 max(11px, calc(var(--u) * 13))/1 var(--ui-font); color: var(--ui-text); background: var(--ui-glass); border: 1px solid var(--ui-line); border-radius: calc(var(--u) * 6); padding: calc(var(--u) * 7) calc(var(--u) * 12); }
/* world labels: V3, constant 14 CSS px */
.wl { position: absolute; display: flex; align-items: center; gap: 8px; padding: 5px 10px; background: var(--ui-label-bg); border: 1px solid var(--ui-line); border-radius: 4px; font: 500 14px/1.2 var(--ui-mono); white-space: nowrap; color: var(--ui-text); }
.wl .key { font-size: 11px; padding: 3px 5px; }
.wl.stack { flex-direction: column; align-items: flex-start; gap: 4px; }
.wl .sys { color: var(--ui-george); letter-spacing: .1em; }
.wl .jp { font: 400 12px/1.2 var(--ui-jp); color: var(--ui-muted); }
.wl.step { color: var(--ui-amber); border-color: var(--ui-amber-line); }
.chev { position: absolute; width: 18px; height: 12px; }
.worb { position: absolute; width: 30px; height: 30px; filter: drop-shadow(0 0 7px rgba(124,198,216,.75)); }
.worb svg { width: 30px; height: 30px; }
/* V2a */
.menu { position: absolute; left: calc(var(--u) * 18); top: calc(var(--u) * 18); height: calc(var(--u) * 64); display: flex; align-items: center; gap: calc(var(--u) * 22); padding: 0 calc(var(--u) * 18); }
.menu .cap { color: var(--ui-text); }
.timebar { position: absolute; left: 50%; top: calc(var(--u) * 18); transform: translateX(-50%); display: grid; grid-template-columns: calc(var(--u) * 150) calc(var(--u) * 760) calc(var(--u) * 176); gap: calc(var(--u) * 30); align-items: center; padding: calc(var(--u) * 16) calc(var(--u) * 26); }
.clock { display: grid; gap: calc(var(--u) * 8); min-width: 0; }
.clock b { font: 500 calc(var(--u) * 46)/1 var(--ui-mono); letter-spacing: .02em; }
.obs { display: flex; align-items: center; gap: calc(var(--u) * 7); font: 500 max(11px, calc(var(--u) * 12))/1 var(--ui-mono); letter-spacing: .14em; text-transform: uppercase; color: var(--ui-muted); white-space: nowrap; }
.obs .eye { width: calc(var(--u) * 16); height: calc(var(--u) * 16); color: var(--ui-blue); flex: none; }
.track { position: relative; height: calc(var(--u) * 64); }
.seg { position: absolute; top: calc(var(--u) * 24); height: calc(var(--u) * 12); border-right: 2px solid var(--ui-divider); background: var(--ui-seg-future); }
.seg span { position: absolute; left: 0; bottom: calc(var(--u) * 18); font: 500 max(11px, calc(var(--u) * 12))/1 var(--ui-mono); letter-spacing: .08em; text-transform: uppercase; color: var(--ui-muted); white-space: nowrap; }
.seg.past { background: var(--ui-seg-past); }
.seg.cur { background: var(--ui-seg-now); box-shadow: inset 0 0 0 1px var(--ui-amber); }
.seg.cur span { color: var(--ui-amber); }
.compact .seg:not(.cur) span { display: none; }
.now { position: absolute; top: calc(var(--u) * 16); width: calc(var(--u) * 3); height: calc(var(--u) * 28); margin-left: calc(var(--u) * -1.5); background: var(--ui-text); border-radius: 2px; }
.tk { position: absolute; top: calc(var(--u) * 44); transform: translateX(-50%); font: 400 max(11px, calc(var(--u) * 12))/1.4 var(--ui-mono); font-style: normal; color: var(--ui-muted); }
.tk.first { transform: none; }
.tk.end { color: var(--ui-danger); transform: translateX(-100%); }
.compact .tk.mid { display: none; }
.compact .timebar { grid-template-columns: max-content calc(var(--u) * 720) max-content; gap: calc(var(--u) * 20); width: max-content; }
.compact .obs { letter-spacing: .06em; }
.count { position: relative; display: grid; gap: calc(var(--u) * 4); padding-left: calc(var(--u) * 24); border-left: 1px solid var(--ui-line); min-width: 0; }
.count span { font: 500 max(11px, calc(var(--u) * 13))/1.15 var(--ui-mono); letter-spacing: .12em; text-transform: uppercase; color: var(--ui-muted); }
.count b { font: 600 calc(var(--u) * 40)/1 var(--ui-font); color: var(--ui-amber); white-space: nowrap; }
.count.pulse::after { content: ""; position: absolute; right: calc(var(--u) * -8); top: 0; width: calc(var(--u) * 8); height: calc(var(--u) * 8); border-radius: 50%; background: var(--ui-amber); }
.par { position: absolute; right: calc(var(--u) * 18); top: calc(var(--u) * 18); width: calc(var(--u) * 300); display: grid; gap: calc(var(--u) * 9); padding: calc(var(--u) * 16) calc(var(--u) * 18); }
.par-h { display: flex; justify-content: space-between; align-items: baseline; gap: calc(var(--u) * 8); }
.par-h .cap { color: var(--ui-blue); }
.par-h b { font: 500 calc(var(--u) * 28)/1 var(--ui-mono); }
.par-h em { font: 600 max(11px, calc(var(--u) * 15))/1 var(--ui-font); font-style: normal; color: var(--ui-text); }
.par-bar { position: relative; height: calc(var(--u) * 8); border-radius: calc(var(--u) * 4); background: var(--ui-par-track); }
.par-bar i { position: absolute; left: 0; top: 0; bottom: 0; border-radius: calc(var(--u) * 4); background: var(--ui-blue); }
.par-bar s { position: absolute; top: calc(var(--u) * -4); width: 1px; height: calc(var(--u) * 16); background: var(--ui-muted); }
.par small { font: 400 max(11px, calc(var(--u) * 12))/1 var(--ui-mono); color: var(--ui-muted); }
.pa { position: absolute; left: calc(var(--u) * 18); bottom: calc(var(--u) * 200); width: calc(var(--u) * 780); display: grid; grid-template-columns: auto minmax(0,1fr); gap: calc(var(--u) * 6) calc(var(--u) * 14); padding: calc(var(--u) * 12) calc(var(--u) * 16); border-color: var(--ui-blue-line); }
.pa .cap { color: var(--ui-blue); grid-row: 1 / 3; align-self: start; padding-top: calc(var(--u) * 3); }
.pa .en { font-size: max(11px, calc(var(--u) * 16)); line-height: 1.35; color: var(--ui-blue-text); }
.pa .jp { font: 400 max(11px, calc(var(--u) * 13))/1.3 var(--ui-jp); color: var(--ui-muted); }
/* V2b dock: wrapper = level0-runtime__dock, height 186 */
.dockwrap { position: absolute; left: 0; right: 0; bottom: 0; height: calc(var(--u) * 186); background: var(--ui-dock-backing); border-top: 1px solid var(--ui-line); }
.dock { position: absolute; left: calc(var(--u) * 14); right: calc(var(--u) * 14); bottom: calc(var(--u) * 12); height: calc(var(--u) * 162); display: grid; grid-template-columns: 24fr 25fr 27fr 24fr; gap: calc(var(--u) * 12); }
.lane { padding: calc(var(--u) * 14) calc(var(--u) * 18); display: grid; grid-template-rows: auto minmax(0,1fr); gap: calc(var(--u) * 9); min-width: 0; overflow: hidden; box-shadow: none; }
.lane.cool { background: var(--ui-glass-cool); }
.lane.step { background: var(--ui-glass-step); border-top-color: var(--ui-amber-line); }
.lane.george { border-top-color: var(--ui-george-line); }
.lane.george .lane-head .cap { color: var(--ui-george); }
.lane-head { display: flex; justify-content: space-between; align-items: center; gap: calc(var(--u) * 8); min-width: 0; }
.lane-body { display: grid; gap: calc(var(--u) * 9); align-content: start; min-height: 0; }
.map svg { width: 100%; height: calc(var(--u) * 108); display: block; }
.map .ml { fill: var(--ui-muted); font-family: var(--ui-mono); }
.name { font-size: calc(var(--u) * 20); font-weight: 600; line-height: 1.1; }
.row { display: flex; gap: calc(var(--u) * 8); flex-wrap: wrap; align-items: center; }
.abil { display: inline-flex; align-items: center; gap: calc(var(--u) * 6); font: 500 max(11px, calc(var(--u) * 12))/1 var(--ui-mono); letter-spacing: .06em; text-transform: uppercase; color: var(--ui-text); }
.abil::before { content: ""; width: calc(var(--u) * 7); height: calc(var(--u) * 7); border-radius: 50%; background: var(--ui-blue); }
.status { display: inline-flex; align-items: center; gap: calc(var(--u) * 6); font: 500 max(11px, calc(var(--u) * 12))/1 var(--ui-mono); letter-spacing: .1em; text-transform: uppercase; color: var(--ui-blue); white-space: nowrap; }
.status::before { content: ""; width: calc(var(--u) * 7); height: calc(var(--u) * 7); border-radius: 50%; background: currentColor; }
.george-line { display: grid; grid-template-columns: calc(var(--u) * 46) minmax(0,1fr); gap: calc(var(--u) * 12); align-items: start; }
.george-line .orb { width: calc(var(--u) * 46); height: calc(var(--u) * 46); }
.george-line .txt { font-size: max(11px, calc(var(--u) * 15)); line-height: 1.4; border-left: 2px solid var(--ui-george-line); padding-left: calc(var(--u) * 10); }
.pips { display: flex; align-items: center; gap: calc(var(--u) * 4); }
.pips i { width: calc(var(--u) * 14); height: calc(var(--u) * 4); border-radius: 2px; background: var(--ui-chip-off); }
.pips i.done, .pips i.now { background: var(--ui-amber); }
.pips em { margin-left: calc(var(--u) * 6); font: 500 max(11px, calc(var(--u) * 11))/1 var(--ui-mono); font-style: normal; color: var(--ui-muted); }
.step-title { font-size: max(11px, calc(var(--u) * 19)); font-weight: 600; line-height: 1.2; color: var(--ui-amber); }
.small { font-size: max(11px, calc(var(--u) * 13)); line-height: 1.35; color: var(--ui-muted); }
.compact .lane.step .small, .compact .map .lane-head .small, .compact .lane.george .row { display: none; }
/* stage moment */
.dimlayer { position: absolute; inset: 0; background: var(--ui-dim); }
.band { position: absolute; left: 0; right: 0; top: 50%; transform: translateY(-50%); display: grid; justify-items: center; gap: calc(var(--u) * 14); padding: calc(var(--u) * 46) calc(var(--u) * 40) calc(var(--u) * 30); background: var(--ui-band); border-top: 1px solid var(--ui-line); border-bottom: 1px solid var(--ui-line); }
.band .t { font: 500 calc(var(--u) * 120)/1 var(--ui-mono); letter-spacing: .02em; }
.band .n { font: 600 calc(var(--u) * 40)/1 var(--ui-font); letter-spacing: .3em; text-transform: uppercase; color: var(--ui-blue); }
.band .jp { font: 400 max(11px, calc(var(--u) * 22))/1.3 var(--ui-jp); letter-spacing: .1em; color: var(--ui-muted); }
.chips { display: flex; flex-wrap: wrap; justify-content: center; gap: calc(var(--u) * 10); margin-top: calc(var(--u) * 8); }
.chips span { font: 500 max(11px, calc(var(--u) * 16))/1 var(--ui-font); padding: calc(var(--u) * 10) calc(var(--u) * 14); border: 1px solid var(--ui-line); border-radius: calc(var(--u) * 5); color: var(--ui-text-soft); }
.chips span.b { border-color: var(--ui-blue-line); color: var(--ui-blue-text); }
.chips span.r { border-color: var(--ui-danger-line); color: var(--ui-danger-text); }
.band .hint { margin-top: calc(var(--u) * 6); font: 500 max(11px, calc(var(--u) * 12))/1 var(--ui-mono); letter-spacing: .14em; text-transform: uppercase; color: var(--ui-muted); }
'''
T = {
 'en': dict(menu='Menu', obs='Unobserved', segs=['Evening','Deliveries','Curfew','Last train'], curfew_in='Curfew in', last_in='Last train in', minutes=lambda n: f'{n} min',
            par='Paranoia', calm='Calm', hint40='Uneasy at 40', pa_cap='PA',
            pa2150='Curfew begins in 10 minutes. Please complete your journey. Thank you for being verifiable.',
            map='Map', known='Known places', prot='Protagonist', char='Character', cover='The Neighbor', abil=['Read People','Negotiate','Blend In'],
            george='George', ask='What do I know?', observe='Observe', step='Current step',
            s2t='Talk to Naila before she leaves at 22:00', s2h='She knows their cameras. Without her there is no way in tonight.',
            g2150="Neither Brant nor Naila. Without one of them, there is no way in tonight.",
            s3t='Get in through the service side', s3h="Naila's camera map shows the gap behind the screen.",
            g2200="We're outside after curfew. That's +5, and the drone is up.", g2150b='Ten minutes to curfew. The café is stacking chairs.',
            transit='TRANSIT · 21:50', evening='Evening services', naila='Naila', talk='Talk', safehouse='Safehouse',
            curfew_name='Curfew', chips=[('','Café closes'),('','Public gate closed'),('b','Service door opens'),('r','Needle drone on patrol'),('b','Outside now: +5 Paranoia')], cont='Any key — continue'),
 'uk': dict(menu='Меню', obs='Не помічено', segs=['Вечір','Доставки','Комендантська','Потяг'], curfew_in='Комендантська через', last_in='Потяг через', minutes=lambda n: f'{n} хв',
            par='Параноя', calm='Спокій', hint40='Тривога з 40', pa_cap='PA',
            pa2150='Комендантська година почнеться за 10 хвилин. Будь ласка, завершіть поїздку. Дякуємо, що ви доступні для перевірки.',
            map='Мапа', known='Відомі місця', prot='Протагоніст', char='Персонаж', cover='Сусід', abil=['Читати людей','Домовлятися','Зливатися з оточенням'],
            george='George', ask='Що я знаю?', observe='Спостерігати', step='Поточний крок',
            s2t='Поговоріть із Найлою до 22:00', s2h='Вона знає їхні камери. Без неї сьогодні шляху всередину немає.',
            g2150='Ні Бранта, ні Найли. Без когось із них сьогодні всередину не потрапимо.',
            s3t='Пройдіть зі службового боку', s3h='Схема камер Найли показує щілину за екраном.',
            g2200='Ми надворі після комендантської. Це +5, і дрон уже в небі.', g2150b='Десять хвилин до комендантської. Кафе вже складає стільці.',
            transit='ТРАНЗИТ · 21:50', evening='Вечірні рейси', naila='Найла', talk='Говорити', safehouse='Сховок',
            curfew_name='Комендантська година', chips=[('','Кафе зачиняється'),('','Публічний пост зачинено'),('b','Службові двері відкрито'),('r','Дрон Needle патрулює'),('b','Ви надворі: +5 до параної')], cont='Будь-яка клавіша — далі'),
}
JP_PA2150 = '夜間外出制限まであと10分です。移動を完了してください。'
def hm(t): a, b = t.split(':'); return int(a)*60+int(b)
def timebar(t, now, nxt, n, pulse):
    W = 760; T0, T1 = hm('18:30'), hm('24:00')
    x = lambda s: (hm(s)-T0)/(T1-T0)*W
    segs = list(zip(t['segs'], ["18:30","21:00","22:00","23:30"], ["21:00","22:00","23:30","24:00"]))
    h = ''
    for name, a, b in segs:
        c = 'seg cur' if hm(a) <= hm(now) < hm(b) else ('seg past' if hm(b) <= hm(now) else 'seg')
        h += f'<div class="{c}" style="left:calc(var(--u)*{x(a):.1f});width:calc(var(--u)*{x(b)-x(a):.1f})"><span>{name}</span></div>'
    h += f'<div class="now" style="left:calc(var(--u)*{x(now):.1f})"></div>'
    for s in ["18:30","21:00","22:00","23:30","24:00"]:
        cls = 'tk end' if s == '24:00' else ('tk first' if s == '18:30' else 'tk mid')
        h += f'<i class="{cls}" style="left:calc(var(--u)*{x(s):.1f})">{s}</i>'
    return f'<div class="timebar panel"><div class="clock"><b>{now}</b><span class="obs">{EYE}{t["obs"]}</span></div><div class="track">{h}</div><div class="count{" pulse" if pulse else ""}"><span>{nxt}</span><b>{t["minutes"](n)}</b></div></div>'
def par(t, v):
    return f'<div class="par panel"><div class="par-h"><span class="cap">{t["par"]}</span><em>{t["calm"]}</em></div><div class="par-bar"><i style="width:{v}%"></i><s style="left:40%"></s><s style="left:70%"></s><s style="left:90%"></s></div><small>{t["hint40"]}</small></div>'
def mapsvg(t, target, known_inexact_hidzu=True, hero=(-4.0, -3.4)):
    x0, y0, x1, y1 = MAP
    k = 108 / (y1 - y0)
    fs = round(11 / k)
    r_dot = round(3 / k); r_hero = round(4 / k); sw = round(1.5 / k, 1); r_vague = round(10 / k)
    g = ''
    labels = {'safehouse': t['safehouse'], 'lira': 'Lira' if t is T['en'] else 'Ліра', 'naila': t['naila'], 'brant': 'Brant' if t is T['en'] else 'Брант'}
    for k in ['safehouse', 'lira', 'naila', 'brant']:
        px, py = pts[k]
        col = 'var(--ui-amber)' if k == target else 'var(--ui-text)'
        g += f'<circle cx="{px:.0f}" cy="{py:.0f}" r="{r_dot}" fill="{col}"/><text x="{px+r_dot*2:.0f}" y="{py-r_dot*1.5:.0f}" class="ml" font-size="{fs}">{labels[k]}</text>'
    hx, hy = pts['hidzu']
    g += f'<circle cx="{hx:.0f}" cy="{hy:.0f}" r="{r_vague}" fill="none" stroke="var(--ui-muted)" stroke-width="{sw}" stroke-dasharray="{r_vague//3} {r_vague//4}"/><text x="{hx+r_vague+8:.0f}" y="{hy-12:.0f}" class="ml" font-size="{fs}">HIDZU</text>'
    ex, ey = P(*hero)
    g += f'<circle cx="{ex:.0f}" cy="{ey:.0f}" r="{r_hero}" fill="none" stroke="var(--ui-text)" stroke-width="{sw}"/>'
    return f'<svg viewBox="{x0} {y0} {x1-x0} {y1-y0}" preserveAspectRatio="xMidYMid meet" role="img" aria-label="Known places">{g}</svg>'
def dock(t, gline, step_t, step_h, step_n, target):
    pips = ''.join('<i class="done"></i>' if k < step_n-1 else ('<i class="now"></i>' if k == step_n-1 else '<i></i>') for k in range(5))
    ab = ''.join(f'<span class="abil">{a}</span>' for a in t['abil'])
    return f'''<div class="dockwrap"><div class="dock">
  <div class="lane panel cool map"><div class="lane-head"><span class="cap">{t["map"]}</span><span class="small">{t["known"]}</span></div><div class="lane-body">{mapsvg(t, target)}</div></div>
  <div class="lane panel"><div class="lane-head"><span class="cap">{t["prot"]}</span><span class="btn">{t["char"]} <span class="key">C</span></span></div><div class="lane-body"><div class="name">{t["cover"]}</div><div class="row">{ab}</div></div></div>
  <div class="lane panel cool george"><div class="lane-head"><span class="cap">{t["george"]}</span><span class="status">{t["obs"]}</span></div><div class="lane-body"><div class="george-line">{ORB}<span class="txt">{gline}</span></div><div class="row"><span class="btn">{t["ask"]}</span><span class="btn">{t["observe"]} <span class="key">O</span></span></div></div></div>
  <div class="lane panel step"><div class="lane-head"><span class="cap">{t["step"]}</span><span class="pips">{pips}<em>{step_n} / 5</em></span></div><div class="lane-body"><div class="step-title">{step_t}</div><div class="small">{step_h}</div></div></div>
</div></div>'''
def world_labels(t, s):
    def L(x, y): return f'left:calc(var(--u)*{x});top:calc(var(--u)*{y})'
    return f'''
<div class="wl stack" style="{L(404,527)}"><span class="sys">{t["transit"]}</span><span>{t["evening"]}</span><span class="jp">夜間運行中</span></div>
<div class="wl step" style="{L(404,625)}">{t["naila"]}</div>
<div class="chev" style="{L(431,607)}">{CHEV}</div>
<div class="wl" style="left:calc(var(--u)*404 + {78 if t is T['uk'] else 70}px);top:calc(var(--u)*611)"><span class="key">E</span><span>{t["talk"]}</span></div>
<div class="wl" style="{L(754,704)}">{t["safehouse"]}</div>
<div class="worb" style="{L(497,644)}">{ORB}</div>'''
def page(title, u, inner, compact=False):
    return f'''<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width={round(1920*u)}">
<title>{title}</title>
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=DM+Mono:wght@400;500&family=DM+Sans:opsz,wght@9..40,400;9..40,500;9..40,600&family=IBM+Plex+Mono:wght@400;500&family=Onest:wght@400;500;600&display=swap" rel="stylesheet">
<style>:root {{ --u: {u}px;{TOKENS}}}{CSS}</style></head><body>
<div class="frame{" compact" if compact else ""}">{inner}</div>
</body></html>
'''
def street(lang, u):
    t = T[lang]
    inner = f'''<img class="world" src="assets/street-2026-10-17.jpg" alt="">
{world_labels(t, u)}
<div class="menu panel"><span class="cap">{t["menu"]}</span><span class="key">Esc</span></div>
{timebar(t, "21:50", t["curfew_in"], 10, True)}
{par(t, 34)}
<div class="pa panel"><span class="cap">{t["pa_cap"]}</span><span class="en">{t["pa2150"]}</span><span class="jp">{JP_PA2150}</span></div>
{dock(t, t["g2150"], t["s2t"], t["s2h"], 2, "naila")}'''
    return page(f'Frame · street 21:50 · {lang} · {round(1920*u)}', u, inner, compact=u < .8)
def moment(lang, u):
    t = T[lang]
    chips = ''.join(f'<span class="{c}">{x}</span>' for c, x in t['chips'])
    inner = f'''<img class="world" src="assets/street-2026-10-17.jpg" alt="">
<div class="dimlayer"></div>
<div class="menu panel"><span class="cap">{t["menu"]}</span><span class="key">Esc</span></div>
{timebar(t, "22:00", t["last_in"], 90, False)}
{par(t, 39)}
<div class="band"><div class="t">22:00</div><div class="n">{t["curfew_name"]}</div><div class="jp">夜間外出制限のお知らせ</div><div class="chips">{chips}</div><div class="hint">{t["cont"]}</div></div>
{dock(t, t["g2150b"], t["s3t"], t["s3h"], 3, None)}'''
    return page(f'Frame · stage moment 22:00 · {lang}', u, inner, compact=u < .8)
open(f'{OUT}/HUD-street-2150.html', 'w').write(street('en', 1))
open(f'{OUT}/HUD-moment-2200.html', 'w').write(moment('en', 1))
open(f'{OUT}/HUD-street-2150-uk-1280.html', 'w').write(street('uk', 0.6667))
print('MAP crop (plate px):', MAP)
print({k: tuple(round(v) for v in p) for k, p in pts.items()})
