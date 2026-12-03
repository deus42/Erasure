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
const PUBLIC_NOTICES:PublicNotice[]=[
 {id:'feed.safety',family:'HIDZU',copy:{en:'A recognized identity keeps Tokyo moving. Safety begins with verification.',uk:'Визнана ідентичність забезпечує рух Токіо. Безпека починається з перевірки.'}},
 {id:'feed.curfew',family:'CIVIC',copy:{en:'Public delivery processing closes at 22:00. Remain in the marked lane until verification finishes.',uk:'Публічний прийом доставок закривається о 22:00. Залишайтеся в позначеній смузі до завершення перевірки.'}},
 {id:'feed.sentiment',family:'CURATED',copy:{en:'Selected resident comment: “Queues are shorter when everyone has their documents ready.” Responses are curated by the civic office.',uk:'Відібраний відгук мешканця: «Черги коротші, коли всі підготували документи». Відгуки добирає міська служба.'}},
 {id:'feed.suppressed',family:'MODERATION',copy:{en:'This submission is unavailable following an identity-compliance review. No public appeal thread is open.',uk:'Цей допис недоступний після перевірки відповідності ідентичності. Публічне обговорення оскарження закрите.'}},
 {id:'feed.ledger',family:'LEDGER',copy:{en:'Nightly warehouse reconciliation closes the ledger at 24:00. Certified write-offs are final.',uk:'Нічна звірка складу закриває відомість о 24:00. Засвідчені списання остаточні.'}},
];
const ADVISORIES:Record<string,Copy>={
 'camera.loop':{en:'HIDZU logistics sector: camera-feed integrity is under review.',uk:'Логістичний сектор HIDZU: перевірка цілісності відеопотоку.'},
 'verification.incomplete':{en:'HIDZU logistics sector: interrupted verification sessions require manual review.',uk:'Логістичний сектор HIDZU: незавершені сеанси перевіряються вручну.'},
 'needle.verified':{en:'HIDZU logistics sector: mobile verification is active. Follow staff directions.',uk:'Логістичний сектор HIDZU: діє мобільна перевірка. Виконуйте вказівки персоналу.'},
 'public.closed':{en:'HIDZU logistics sector: public access is closed for curfew.',uk:'Логістичний сектор HIDZU: публічний доступ закритий на комендантську годину.'},
 'cache.witnessed':{en:'HIDZU logistics sector: a protected shipment is under inventory review.',uk:'Логістичний сектор HIDZU: триває перевірка обліку захищеної партії.'},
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
  warehouse_public: ['Warehouse · Receiving', 'Склад · Приймання'], warehouse_service: ['Service hatch', 'Службовий вхід'],
  breaker: ['Breaker', 'Щиток'], cache: ['Insulin · Lot 041', 'Інсулін · Партія 041'], manifest: ['Manifest desk', 'Стіл із накладною'],
  exit_emergency: ['Emergency exit', 'Аварійний вихід'], exit_public: ['Receiving exit', 'Вихід до двору'],
  exit_service: ['Service exit', 'Службовий вихід'],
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
const TIMELINE:Record<string,Copy>={
 'mission.accepted':{en:'Accepted Lira’s request',uk:'Прийнято прохання Ліри'},'mission.departed':{en:'Operation departure confirmed',uk:'Підтверджено вихід на операцію'},
 'contact.naila':{en:'Consulted Naila',uk:'Розмова з Найлою'},'contact.brant':{en:'Consulted Ban',uk:'Розмова з Баном'},
 'route.public':{en:'Public delivery access accepted',uk:'Прийнято публічний доступ доставки'},'route.service':{en:'Entered the service side',uk:'Вхід сервісним обходом'},
 'manifest.recognized':{en:'Recognized the Cold Iron shipment',uk:'Розпізнано партію Cold Iron'},'manifest.studied':{en:'Studied the manifest',uk:'Вивчено накладну'},'manifest.copied':{en:'Copied the manifest',uk:'Скопійовано накладну'},
 'medkits.secured':{en:'Took the insulin box',uk:'Забрано коробку з інсуліном'},'medkits.returned':{en:'Box handed to Lira; receipt for lot 041',uk:'Коробку передано Лірі; квитанція на партію 041'},'transit.validated':{en:'Discrepancy logged; lot 041 exposed',uk:'Розбіжність зафіксовано; партію 041 викрито'},
 'interception':{en:'Intercepted by security',uk:'Перехоплено охороною'},'interception.escape':{en:'Costed physical breakaway',uk:'Фізичний відрив із заявленою ціною'},'recovery.hide':{en:'Recovered to Clear in cover',uk:'Увагу скинуто в укритті'},'recovery.blend':{en:'Recovered to Clear in the queue',uk:'Увагу скинуто в черзі'},
 'camera.loop':{en:'Used the logistics camera loop',uk:'Використано цикл камер логістики'},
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
export function operationNextAction(run:Level0RunState,uk:boolean):string {
 const op=run.hidzuEpisode?.operation;
 const t=(en:string,ua:string)=>uk?ua:en;
 if(!op)return '';
 if (run.hidzuEpisode?.zone === 'warehouse') {
   if (run.surveillance.level !== 'clear') return t('Crouch behind a rack and stay out of sight until the search ends.', 'Пригніться за стелажем і перечекайте обшук.');
   if (op.medkits) return t('Take the case back to Lira. The emergency door opens into the alley.', 'Віднесіть коробку Лірі. Аварійні двері ведуть у провулок.');
   return t('Find the cyan cooler. When the guard and camera turn away, press E and stay still.', 'Знайдіть шафу з блакитним підсвічуванням. Коли охоронець і камера відвернуться, натисніть E й стійте нерухомо.');
 }
 if(run.surveillance.level!=='clear')return run.hidzuEpisode?.feedback==='episode.recovering'
  ?t('Cover is holding. Stay here with time running until Clear; O also pauses recovery.','Укриття працює. Залишайтеся тут із увімкненим часом до зняття підозри; O також зупиняє відновлення.')
  :run.hidzuEpisode?.feedback==='episode.cover_needed'&&!run.surveillance.directlyObserved
   ?t('Out of sight, but outside a hiding position. Move to Screen cover beside the wall, then stay unobserved until Clear. O pauses recovery.','Вас не видно, але ви поза місцем укриття. Підійдіть до мітки «Укриття біля огорожі» й залишайтеся непомітними до зняття підозри. O зупиняє відновлення.')
  :t('Break sight behind the low service screen. O identifies discovered cover positions. Go around the crossing end, turn onto the side away from the watchers and stay until Clear; O pauses recovery.','Сховайтеся за низькою сервісною огорожею. O показує відкриті позиції укриття. Обійдіть її край біля переходу, зверніть на бік, закритий від нагляду, й залишайтеся до зняття підозри; O зупиняє відновлення.');
 if(!op.accepted)return t('Lira waits beside the starting crossing. Walk close and press E. O shows known places.','Ліра чекає біля початкового переходу. Підійдіть і натисніть E. O показує відомі місця.');
 if(!op.departed)return t('Talk to Ban or Naila. The first conversation records your restart point. O shows where they are.','Поговоріть із Баном або Найлою. Перша розмова зафіксує точку перезапуску. O показує, де вони.');
 if(!op.medkits&&op.publicAuthorized)return t('You are in the gate log as Ban. Cross the open barrier to the marked HIDZU delivery yard. Click its ground label to walk there. Keep clear of the patrol.','Ви в журналі поста як Бан. Перетніть відкритий шлагбаум до позначеного двору доставок HIDZU. Натисніть його назву біля землі, щоб підійти. Уникайте поля зору патруля.');
 if(!op.medkits)return run.worldClock.curfewActive
  ?t('Public processing is closed. The service side needs Naila’s camera map. Wait behind cover, not in the light.','Публічний прийом закритий. Для службового боку потрібна схема камер Найли. Чекайте в укритті, а не на світлі.')
  :t('From 21:00 both ways in are open: the post takes Ban’s name until 22:00, and the service gap needs Naila’s map.','З 21:00 відкриті обидва шляхи: пост приймає ім’я Бана до 22:00, а для службового проходу потрібна схема Найли.');
 if(!run.completion.medkitsReturned)return t('Bring the box to Lira at the starting crossing. Press E and hand it over.','Віднесіть коробку Лірі біля початкового переходу. Натисніть E і передайте її.');
 if(!run.completion.transitValidated)return t('At the safehouse door, press E and match Lira’s receipt against the warehouse extract before midnight.','Біля дверей сховку натисніть E і звірте квитанцію Ліри з витягом складу до півночі.');
 return t('Lot 041 is exposed. Review the outcome, keep exploring or end the demo.','Партію 041 викрито. Перегляньте підсумок, продовжте дослідження або завершіть демо.');
}
