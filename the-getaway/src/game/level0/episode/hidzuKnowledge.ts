import type { Level0RunState } from '../runtime/types';
import type { WorldPoint } from '../layout/types';
import { describeLevel0Fact, describeLevel0Source } from '../../../components/level0/level0RpgCopy';
import { OPERATION_ANCHORS, OPERATION_HIDING_ENTRANCES, operationBeat, operationNear, operationInteractionRadius } from './hidzuOperation';
import { LOGISTICS_CAMERAS, isHidzuRestrictedPoint } from './hidzuNetwork';

export const operationTime=(minute:number):string=>`${Math.floor(minute/60)%24}:${String(Math.floor(minute)%60).padStart(2,'0')}`;
type Copy={en:string;uk:string};
export interface PublicNotice {id:string;family:string;copy:Copy}
const PUBLIC_NOTICES:PublicNotice[]=[
 {id:'feed.safety',family:'HIDZU',copy:{en:'A recognized identity keeps Tokyo moving. Safety begins with verification.',uk:'Визнана ідентичність забезпечує рух Токіо. Безпека починається з перевірки.'}},
 {id:'feed.curfew',family:'CIVIC',copy:{en:'Public delivery processing closes at 22:00. Remain in the marked lane until verification finishes.',uk:'Публічний прийом доставок закривається о 22:00. Залишайтеся в позначеній смузі до завершення перевірки.'}},
 {id:'feed.sentiment',family:'CURATED',copy:{en:'Selected resident comment: “Queues are shorter when everyone has their documents ready.” Responses are curated by the civic office.',uk:'Відібраний відгук мешканця: «Черги коротші, коли всі підготували документи». Відгуки добирає міська служба.'}},
 {id:'feed.suppressed',family:'MODERATION',copy:{en:'This submission is unavailable following an identity-compliance review. No public appeal thread is open.',uk:'Цей допис недоступний після перевірки відповідності ідентичності. Публічне обговорення оскарження закрите.'}},
 {id:'feed.transit',family:'TRANSIT',copy:{en:'Outbound cargo credentials require terminal validation. Nightly reconciliation closes processing at 24:00.',uk:'Пропуски на вихідні вантажні маршрути потребують підтвердження в терміналі. Нічна звірка закриває обробку о 24:00.'}},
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
 const labels:Record<string,string>={HIDZU:'HIDZU',CIVIC:uk?'МІСЬКЕ ОГОЛОШЕННЯ':'CIVIC NOTICE',CURATED:uk?'ВІДІБРАНИЙ ВІДГУК':'CURATED SENTIMENT',MODERATION:uk?'МОДЕРАЦІЯ':'SUPPRESSION',TRANSIT:uk?'ТРАНЗИТ':'TRANSIT'};
 return [...PUBLIC_NOTICES.map(entry=>`${labels[entry.family]} · ${entry.copy[uk?'uk':'en']}`),...operationAdvisories(run,uk)];
}
export interface KnownMarker {id:string;label:string;position:WorldPoint;exact:boolean}
/** Read-only known locations. District guidance never becomes a safe route. */
export function operationKnownMarkers(run:Level0RunState,uk:boolean):KnownMarker[]{
 const markers:KnownMarker[]=[{id:'safehouse',label:uk?'Сховок':'Safehouse',position:OPERATION_ANCHORS.safehouse,exact:true},{id:'lira',label:uk?'Ліра':'Lira',position:OPERATION_ANCHORS.lira,exact:true}];
 if(run.hidzuEpisode?.operation?.accepted){
  const verified=run.hidzuEpisode.operation.route==='public';
  markers.push({id:'naila',label:uk?'Найла':'Naila',position:OPERATION_ANCHORS.naila,exact:true},{id:'brant',label:uk?'Брант':'Brant',position:OPERATION_ANCHORS.brant,exact:true},{id:'hidzu',label:verified?(uk?'HIDZU · двір доставок':'HIDZU · delivery yard'):'HIDZU',position:verified?{x:1,y:15.5}:{x:1,y:15},exact:verified});
 }
 for(const [id,entrance] of Object.entries(OPERATION_HIDING_ENTRANCES))if(run.mapKnowledge.discoveredLocationIds.includes(id)){
  // The known screen has usable ground on both sides. Show the current side,
  // never a prediction of which side is safe from an unseen observer.
  const position=id==='hide.service_recess'?{x:(run.hidzuEpisode?.position.x??run.player.position.x)<2.92?1.3:4.2,y:4.2}:entrance;
  markers.push({id,position,exact:true,label:id==='hide.service_recess'?(uk?'Укриття біля огорожі':'Screen cover'):(uk?'Сервісна ніша':'Maintenance recess')});
 }
 if(run.facts.known['fact.naila.connected_terminal'])markers.push({id:'camera-terminal',label:uk?'Термінал':'Terminal',position:OPERATION_ANCHORS.camera,exact:true});
 for(const camera of LOGISTICS_CAMERAS)if(run.contacts.naila.consulted||run.hidzuEpisode?.operation?.network.discoveredCameraIds.includes(camera.id))markers.push({id:camera.id,label:uk?'Камера':'Camera',position:camera.position,exact:true});
 return markers;
}
const TIMELINE:Record<string,Copy>={
 'mission.accepted':{en:'Accepted Lira’s offer',uk:'Прийнято пропозицію Ліри'},'mission.departed':{en:'Operation departure confirmed',uk:'Підтверджено вихід на операцію'},
 'contact.naila':{en:'Consulted Naila',uk:'Розмова з Найлою'},'contact.brant':{en:'Consulted Brant',uk:'Розмова з Брантом'},
 'route.public':{en:'Public delivery access accepted',uk:'Прийнято публічний доступ доставки'},'route.service':{en:'Entered the service side',uk:'Вхід сервісним обходом'},
 'manifest.recognized':{en:'Recognized the Cold Iron shipment',uk:'Розпізнано партію Cold Iron'},'manifest.studied':{en:'Studied the manifest',uk:'Вивчено накладну'},'manifest.copied':{en:'Copied the manifest',uk:'Скопійовано накладну'},
 'medkits.secured':{en:'Recovered the medkits',uk:'Забрано аптечки'},'medkits.returned':{en:'Handed medkits to Lira; credential issued',uk:'Аптечки передано Лірі; пропуск видано'},'transit.validated':{en:'Outbound credential validated',uk:'Підтверджено транзитний пропуск'},
 'interception':{en:'Intercepted by security',uk:'Перехоплено охороною'},'interception.escape':{en:'Costed physical breakaway',uk:'Фізичний відрив із заявленою ціною'},'recovery.hide':{en:'Recovered to Clear in cover',uk:'Увагу скинуто в укритті'},'recovery.blend':{en:'Recovered to Clear in the queue',uk:'Увагу скинуто в черзі'},
 'camera.loop':{en:'Used the logistics camera loop',uk:'Використано цикл камер логістики'},
};
export function operationDossier(run:Level0RunState,uk:boolean):string[]{
 const t=(en:string,ua:string)=>uk?ua:en;
 const lines=[t('OBJECTIVE · ','ЗАВДАННЯ · ')+operationBeat(run,uk),t('PEOPLE · ','ЛЮДИ · ')+(['lira','naila','brant'] as const).map(id=>`${id==='lira'?t('Lira','Ліра'):id==='naila'?t('Naila','Найла'):t('Brant','Брант')}: ${run.contacts[id].consulted?t('consulted','розмовляли'):t('not consulted','не розмовляли')}`).join('; '),t('KNOWN PLACES · ','ВІДОМІ МІСЦЯ · ')+operationKnownMarkers(run,uk).map(marker=>marker.label+(marker.exact?'':t(' (district only)',' (лише район)'))).join(', '),t('FACTS AND SOURCES','ФАКТИ ТА ДЖЕРЕЛА')];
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
 if(run.surveillance.level!=='clear')return run.hidzuEpisode?.feedback==='episode.recovering'
  ?t('Cover is holding. Stay here with time running until Clear; O also pauses recovery.','Укриття працює. Залишайтеся тут із увімкненим часом до зняття підозри; O також зупиняє відновлення.')
  :run.hidzuEpisode?.feedback==='episode.cover_needed'&&!run.surveillance.directlyObserved
   ?t('Out of sight, but outside a hiding position. Move to Screen cover beside the wall, then stay unobserved until Clear. O pauses recovery.','Вас не видно, але ви поза місцем укриття. Підійдіть до мітки «Укриття біля огорожі» й залишайтеся непомітними до зняття підозри. O зупиняє відновлення.')
  :t('Break sight behind the low service screen. O identifies discovered cover positions. Go around the crossing end, turn onto the side away from the watchers and stay until Clear; O pauses recovery.','Сховайтеся за низькою сервісною огорожею. O показує відкриті позиції укриття. Обійдіть її край біля переходу, зверніть на бік, закритий від нагляду, й залишайтеся до зняття підозри; O зупиняє відновлення.');
 if(!op.accepted)return t('Lira waits beside the starting crossing. Walk close and press E. O shows known places.','Ліра чекає біля початкового переходу. Підійдіть і натисніть E. O показує відомі місця.');
 if(!op.departed)return t('Return to the crossing where you began. Press E at Safehouse, review departure and confirm. O shows its location.','Поверніться до переходу, де почали. Натисніть E біля сховку, перевірте готовність і підтвердьте вихід. O показує його місце.');
 if(!op.medkits&&run.hidzuEpisode&&operationNear(run.hidzuEpisode.position,OPERATION_ANCHORS.cache,operationInteractionRadius('cache')))return run.surveillance.directlyObserved
  ?op.publicAuthorized?t('Locker watched. Remain at the latch until the patrol and camera turn away. O pauses them too; resume to wait.','Шафа під наглядом. Залишайтеся біля засувки, доки патруль та камера не відвернуться. O також зупиняє їх; відновіть час, щоб зачекати.')
   :t('Locker watched. Move behind cover and approach when the patrol and camera turn away. O pauses them too.','Шафа під наглядом. Відійдіть в укриття й підійдіть, коли патруль та камера відвернуться. O також зупиняє їх.')
  :t('Locker clear. Press E, then Open locker · six seconds. Moving or E cancels an unfinished opening.','Шафа поза наглядом. Натисніть E, потім «Відкрити шафу · шість секунд». Рух або E скасовує незавершене відкриття.');
 if(!op.medkits&&run.hidzuEpisode&&isHidzuRestrictedPoint(run.hidzuEpisode.position))return t('Find the service locker beside HIDZU. Wait for the patrol to turn away, approach the latch and press E. Start unobserved; opening takes six live seconds. Being seen can bring security.','Знайдіть сервісну шафу біля HIDZU. Дочекайтеся розвороту патруля, підійдіть до засувки й натисніть E. Починайте без спостереження; відкриття триває шість секунд. Якщо вас помітять, прийде охорона.');
 if(!op.medkits&&op.publicAuthorized)return t('Delivery cover accepted. Cross the open barrier at the marked HIDZU delivery yard. Click its ground label to walk there. Keep clear of the patrol.','Легенду доставки прийнято. Перетніть відкритий шлагбаум до позначеного двору доставок HIDZU. Натисніть його назву біля землі, щоб підійти. Уникайте поля зору патруля.');
 if(!op.medkits)return run.worldClock.curfewActive
  ?t('Public processing is closed. Use the service side; Brant can explain the way. Wait behind cover, not in the light.','Публічний прийом закритий. Скористайтеся сервісним обходом; Брант пояснить шлях. Чекайте в укритті, а не на світлі.')
  :t('Approach the checkpoint and press E for delivery verification, or take the service side. O pauses to inspect.','Підійдіть до КПП й натисніть E для перевірки доставки або йдіть сервісним обходом. O зупиняє час для огляду.');
 if(!run.completion.medkitsReturned)return t('Bring the case to Lira at the starting crossing. Press E and explicitly hand it over.','Поверніть ящик Лірі біля початкового переходу. Натисніть E та передайте аптечки.');
 if(!run.completion.transitValidated)return t('At the starting crossing, press E at Safehouse and validate Lira’s credential before midnight.','Біля початкового переходу натисніть E у сховку й підтвердьте пропуск Ліри до півночі.');
 return t('Passage is secured. Review the outcome, continue exploring or end the demo.','Транзит підтверджено. Перегляньте підсумок, продовжте дослідження або завершіть демо.');
}
