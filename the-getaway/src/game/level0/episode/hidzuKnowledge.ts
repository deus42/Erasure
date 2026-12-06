import { AUGUST_POST } from './augustGeometry';
import type { Level0RunState } from '../runtime/types';
import type { WorldPoint } from '../layout/types';
import { describeLevel0Fact, describeLevel0Source } from '../../../components/level0/level0RpgCopy';
import { OPERATION_ANCHORS, OPERATION_HIDING_ENTRANCES, operationAnchorPresent } from './hidzuOperation';
import { currentStep } from './currentStep';
import { LOGISTICS_CAMERAS } from './hidzuNetwork';

export const operationTime=(minute:number):string=>`${Math.floor(minute/60)%24}:${String(Math.floor(minute)%60).padStart(2,'0')}`;
type Copy={en:string;uk:string};
export interface PublicNotice {id:string;family:string;copy:Copy}
const PUBLIC_NOTICES: PublicNotice[] = [
  { id: 'feed.safety', family: 'HIDZU', copy: { en: "Tokyo moves more smoothly when it knows who you are. Please keep your identity current.", uk: "Токіо рухається плавніше, коли знає, хто ви. Просимо підтримувати свою особу в актуальному стані." } },
  { id: 'feed.curfew', family: 'CIVIC', copy: { en: "Public delivery intake ends at 22:00. Please remain in the marked lane until you have been verified. We appreciate your stillness.", uk: "Загальне приймання доставок завершується о 22:00. Просимо залишатися в позначеній смузі до завершення верифікації. Ми цінуємо вашу непорушність." } },
  { id: 'feed.sentiment', family: 'CURATED', copy: { en: "Curated resident sentiment: “I keep my papers in a sandwich bag. Saves time at the scanner. I eat my sandwiches at home now.” Sentiment is curated by your civic office.", uk: "Добірка настроїв мешканців: «Документи ношу в пакетику для бутербродів. На сканері так швидше. Бутерброди тепер їм удома». Настрої мешканців курує ваше муніципальне управління." } },
  { id: 'feed.suppressed', family: 'MODERATION', copy: { en: "This submission was withheld after an identity review. We were unable to confirm that anyone wrote it. Public appeals are closed.", uk: "Це звернення притримано після перевірки особи. Нам не вдалося підтвердити, що його хтось написав. Приймання публічних апеляцій закрито." } },
  { id: 'feed.ledger', family: 'LEDGER', copy: { en: "The warehouse ledger closes at 24:00. Certified write-offs carry forward as final. Items certified destroyed are expected to remain so.", uk: "Складська відомість закривається о 24:00. Засвідчені списання переносяться як остаточні. Очікується, що позиції, засвідчені як знищені, такими й залишаться." } },
];
const ADVISORIES: Record<string, Copy> = {
  'camera.loop': { en: "HIDZU logistics sector · We are looking into a small fault in the camera feed. Please continue to behave as if observed.", uk: "Логістичний сектор HIDZU · Ми з’ясовуємо причину невеликого збою в каналі камер. Просимо й далі поводитися так, ніби за вами спостерігають." },
  'verification.incomplete': { en: "HIDZU logistics sector · A check was left unfinished. Staff will be glad to complete it in person.", uk: "Логістичний сектор HIDZU · Одну верифікацію залишено незавершеною. Персонал радо завершить її особисто." },
  'needle.verified': { en: "HIDZU logistics sector · Mobile verification is in service overhead. Please follow staff directions and look up when asked.", uk: "Логістичний сектор HIDZU · Над вами працює мобільна верифікація. Просимо виконувати вказівки персоналу й дивитися вгору, коли вас попросять." },
  'public.closed': { en: "HIDZU logistics sector · Public entry is closed for curfew. Thank you for planning ahead.", uk: "Логістичний сектор HIDZU · Загальний вхід зачинено на час комендантської години. Дякуємо, що спланували все заздалегідь." },
  'cache.witnessed': { en: "HIDZU logistics sector · A protected shipment has been referred for inventory review. Nothing is missing until the count is complete.", uk: "Логістичний сектор HIDZU · Один охоронюваний вантаж передано на інвентаризаційну перевірку. Нічого не зникло, доки підрахунок не завершено." },
};
/** Public notices use confirmed local events after the recorded OPEN-SOC-001 latency. */
export function operationAdvisories(run:Level0RunState,uk:boolean):string[]{
 const seen=new Set<string>();
 return [...(run.hidzuEpisode?.operation?.events??[])].reverse().filter(event=>{
  if(!ADVISORIES[event.id]||seen.has(event.id)||run.worldClock.currentMinute-event.minute<15||(event.id==='camera.loop'&&event.detail!=='traced'))return false;
  seen.add(event.id);return true;
 }).slice(0,3).map(event=>ADVISORIES[event.id][uk?'uk':'en']);
}
export function operationFeed(run:Level0RunState,uk:boolean):string[]{
 const labels:Record<string,string>={HIDZU:'HIDZU',CIVIC:uk?'МІСЬКЕ ОГОЛОШЕННЯ':'CIVIC NOTICE',CURATED:uk?'ВІДІБРАНИЙ ВІДГУК':'CURATED SENTIMENT',MODERATION:uk?'МОДЕРАЦІЯ':'SUPPRESSION',LEDGER:uk?'ВІДОМІСТЬ':'LEDGER'};
 return [...PUBLIC_NOTICES.map(entry=>`${labels[entry.family]} · ${entry.copy[uk?'uk':'en']}`),...operationAdvisories(run,uk)];
}
export interface KnownMarker {id:string;label:string;position:WorldPoint;exact:boolean}
export const DEVICE_NAMES = {
  warehouse_public: ["Warehouse receiving bay", "Зона приймання складу"],
  warehouse_service: ["Service hatch", "Службовий люк"],
  breaker: ["Power breaker", "Щиток"],
  cache: ["Lot 041 cooler", "Холодильник партії 041"],
  manifest: ["Warehouse manifest desk", "Стіл маніфестів на складі"],
  exit_emergency: ["Emergency exit to alley", "Аварійний вихід у провулок"],
  exit_public: ["Receiving bay exit", "Вихід із зони приймання"],
  exit_service: ["Service hatch exit", "Вихід через службовий люк"],
} as const;
export type DeviceId = keyof typeof DEVICE_NAMES;
export const isDeviceId = (id: string): id is DeviceId => Object.prototype.hasOwnProperty.call(DEVICE_NAMES, id);
const deviceMarker = (id: DeviceId, uk: boolean): KnownMarker => ({
  id, label: DEVICE_NAMES[id][uk ? 1 : 0], position: OPERATION_ANCHORS[id], exact: true,
});
/** Read-only known locations. District guidance never becomes a safe route. */
export function operationKnownMarkers(run:Level0RunState,uk:boolean):KnownMarker[]{
 if (run.hidzuEpisode?.zone === 'warehouse') {
   return (['breaker','cache','manifest','exit_emergency','exit_public','exit_service'] as const).map(id => deviceMarker(id, uk));
 }
 const markers:KnownMarker[]=[{id:'safehouse',label:uk?'Сховок':'Safehouse',position:OPERATION_ANCHORS.safehouse,exact:true},{id:'lira',label:uk?'Ліра':'Lira',position:OPERATION_ANCHORS.lira,exact:true}];
 if(run.hidzuEpisode?.operation?.accepted){
  const verified=run.hidzuEpisode.operation.route==='public';
  if (operationAnchorPresent('naila', run)) markers.push({id:'naila',label:uk?'Найла':'Naila',position:OPERATION_ANCHORS.naila,exact:true});
  if (operationAnchorPresent('brant', run)) markers.push({id:'brant',label:uk?'Бан':'Ban',position:OPERATION_ANCHORS.brant,exact:true});
  markers.push({id:'hidzu',label:verified?(uk?'HIDZU · двір доставок':'HIDZU · delivery yard'):'HIDZU',position:verified ? AUGUST_POST.deliveryYard : OPERATION_ANCHORS.gate,exact:verified});
 }
 for (const id of ['warehouse_public', 'warehouse_service'] as const) {
   if (operationAnchorPresent(id, run)) markers.push(deviceMarker(id, uk));
 }
 for(const [id,entrance] of Object.entries(OPERATION_HIDING_ENTRANCES))if(run.mapKnowledge.discoveredLocationIds.includes(id)){
  markers.push({id,position:entrance,exact:true,label:id==='hide.service_recess'?(uk?'Укриття біля огорожі':'Screen cover'):(uk?'Сервісна ніша':'Maintenance recess')});
 }
 if(run.facts.known['fact.naila.connected_terminal'])markers.push({id:'camera-terminal',label:uk?'Термінал':'Terminal',position:OPERATION_ANCHORS.camera,exact:true});
 for(const camera of LOGISTICS_CAMERAS)if(run.contacts.naila.consulted||run.hidzuEpisode?.operation?.network.discoveredCameraIds.includes(camera.id))markers.push({id:camera.id,label:uk?'Камера':'Camera',position:camera.position,exact:true});
 return markers;
}
const TIMELINE: Record<string, Copy> = {
  'mission.accepted': { en: "Took the job from Lira", uk: "Узяв у Ліри роботу" },
  'mission.departed': { en: "Set out for the warehouse", uk: "Вирушив до складу" },
  'contact.naila': { en: "Spoke to Naila", uk: "Поговорив із Найлою" },
  'contact.brant': { en: "Spoke to Ban", uk: "Поговорив із Баном" },
  'route.public': { en: "Cleared the gate as a delivery courier", uk: "Пройшов браму як кур’єр доставки" },
  'route.service': { en: "Went in through the service side", uk: "Зайшов зі службового боку" },
  'manifest.recognized': { en: "Picked out the Cold Iron shipment", uk: "Упізнав вантаж Cold Iron" },
  'manifest.studied': { en: "Read the manifest", uk: "Прочитав маніфест" },
  'manifest.copied': { en: "Copied the manifest", uk: "Скопіював маніфест" },
  'medkits.secured': { en: "Lifted Lot 041 from the cooler", uk: "Витяг партію 041 з холодильника" },
  'medkits.returned': { en: "Handed Lira the insulin and got a clinic receipt for Lot 041", uk: "Віддав Лірі інсулін і отримав квитанцію клініки на партію 041" },
  'transit.validated': { en: "Logged the discrepancy and exposed Lot 041", uk: "Зафіксував розбіжність і викрив партію 041" },
  'interception': { en: "Stopped by security", uk: "Зупинила охорона" },
  'interception.escape': { en: "Broke away from security at a cost", uk: "Вирвався від охорони, і не задарма" },
  'recovery.hide': { en: "Returned to Clear in cover", uk: "Пересидів до «Чисто» в укритті" },
  'recovery.blend': { en: "Returned to Clear in the queue", uk: "Достояв до «Чисто» в черзі" },
  'camera.loop': { en: "Set the logistics feed on a loop", uk: "Зациклив логістичний канал" },
};
export function operationDossier(run:Level0RunState,uk:boolean):string[]{
 const t=(en:string,ua:string)=>uk?ua:en;
 const lines=[t('OBJECTIVE · ','ЗАВДАННЯ · ')+currentStep(run,uk).title,t('PEOPLE · ','ЛЮДИ · ')+(['lira','naila','brant'] as const).map(id=>`${id==='lira'?t('Lira','Ліра'):id==='naila'?t('Naila','Найла'):t('Ban','Бан')}: ${run.contacts[id].consulted?t('consulted','розмовляли'):t('not consulted','не розмовляли')}`).join('; '),t('KNOWN PLACES · ','ВІДОМІ МІСЦЯ · ')+operationKnownMarkers(run,uk).map(marker=>marker.label+(marker.exact?'':t(' (district only)',' (лише район)'))).join(', '),t('FACTS AND SOURCES','ФАКТИ ТА ДЖЕРЕЛА')];
 for(const known of Object.values(run.facts.known))lines.push(`${describeLevel0Fact(known.factId,uk)} — ${known.acquisitionIds.map(source=>describeLevel0Source(source,uk)).join(', ')}`);
 for(const research of run.rpg.researchEvents)lines.push(t('Used in research: ','Використано в дослідженні: ')+describeLevel0Fact(research.consumedFactId,uk));
 lines.push(t('TIMELINE','ХРОНОЛОГІЯ'));
 for(const event of run.hidzuEpisode?.operation?.events??[])if(TIMELINE[event.id])lines.push(`${operationTime(event.minute)} · ${TIMELINE[event.id][uk?'uk':'en']}`);
 return lines;
}

/** A concrete next action from known mission state, never a hidden route. */
export function operationNextAction(run: Level0RunState, uk: boolean): string {
  const op = run.hidzuEpisode?.operation;
  const t = (en: string, ua: string) => (uk ? ua : en);
  if (!op) return '';
  if (run.hidzuEpisode?.zone === 'warehouse') {
    if (run.surveillance.level !== 'clear') return t("Crouch behind a rack. Stay out of sight until the search ends.", "Присядь за стелажем. Не показуйся, доки пошук не скінчиться.");
    if (op.medkits) return t("Bring the case to Lira. The green emergency door lets out into the alley.", "Віднеси коробку Лірі. Зелені аварійні двері виходять у провулок.");
    return t("At the cyan cooler, wait for the guard and camera to turn away. Press E and hold still.", "Біля блакитного холодильника дочекайся, доки охоронець і камера відвернуться. Натисни E і не рухайся.");
  }
  if (run.surveillance.level !== 'clear') {
    if (run.hidzuEpisode?.feedback === 'episode.recovering') {
      return t("Stay in cover and let the clock run until Clear. O pauses recovery.", "Сиди в укритті, і хай годинник іде, доки не стане «Чисто». Клавіша O ставить відновлення на паузу.");
    }
    if (run.hidzuEpisode?.feedback === 'episode.cover_needed' && !run.surveillance.directlyObserved) {
      return t("You’re out of sight. Go to Screen cover by the wall and stay until Clear. O pauses recovery.", "Тебе не видно. Іди до укриття «Ширма» біля стіни й сиди там, доки не стане «Чисто». Клавіша O ставить відновлення на паузу.");
    }
    return t("Cut around the screen at the crossing end and stay on its hidden side until Clear. O shows discovered cover and pauses recovery.", "Обійди ширму біля переходу й лишайся за нею, доки не стане «Чисто». Клавіша O показує знайдені укриття й ставить відновлення на паузу.");
  }
  if (!op.accepted) return t("Lira’s by the starting crossing. Walk up and press E. O shows known places.", "Ліра біля переходу, з якого ти почав. Підійди й натисни E. Клавіша O показує відомі місця.");
  if (!op.departed) return t("Talk to Ban or Naila. Your first contact sets your restart point. O shows where they are.", "Поговори з Баном або Найлою. Від першої розмови залежить, звідки почнеш наступну спробу. Клавіша O показує, де вони.");
  if (!op.medkits && op.publicAuthorized) return t("The gate logged you as Ban. Click the HIDZU delivery yard’s ground label to walk through the open barrier. Stay out of the patrol’s sight.", "Брама записала тебе як Бана. Клацни на підпис вантажного двору HIDZU на землі, щоб пройти через відкритий шлагбаум. Не потрапляй патрулю на очі.");
  if (!op.medkits) {
    return run.worldClock.curfewActive
      ? t("The public gate is shut. Take the service side with Naila’s camera map. Wait in cover.", "Загальну браму зачинено. Іди службовим боком за Найлиною картою камер. Перечекай в укритті.")
      : t("Both routes open at 21:00. The gate takes Ban’s name until 22:00. The service gap needs Naila’s map.", "Обидва шляхи відкриваються о 21:00. Брама приймає ім’я Бана до 22:00. Для службового проходу потрібна Найлина карта.");
  }
  if (!run.completion.medkitsReturned) return t("Take the box to Lira at the starting crossing. Press E to hand it over.", "Віднеси коробку Лірі до переходу, з якого ти почав. Натисни E, щоб віддати.");
  if (!run.completion.transitValidated) return t("Press E at the safehouse door. Match the clinic receipt to the warehouse extract before midnight.", "Натисни E біля дверей сховку. До півночі звір квитанцію клініки зі складською випискою.");
  return t("Lot 041 is public. Read the outcome, stay in the district, or end your run.", "Про партію 041 тепер знають усі. Прочитай, чим усе скінчилося, залишся в районі або заверши спробу.");
}
