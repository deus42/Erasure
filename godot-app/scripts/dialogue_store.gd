class_name DialogueStore
extends RefCounted
## Case 01 (Lot 041) dialogue, clue and Phone state for the E0 corner.
##
## Owns every EN/UK string the corner HUD shows. Rules:
## - Knowledge over flags: evidence choices open from what the player has
##   actually inspected, never from arbitrary quest switches.
## - Binary abilities only (lit or used). No numbers, dice or percentages.
## - `ти` for Lira, Ban, the Phone and UI prompts; polite `ви` for HIDZU
##   notices and the gate scanner.

signal state_changed()
signal clue_discovered(clue_id: String)
signal phone_log_added(entry: Dictionary)
signal language_changed(lang: String)

const CLUE_IDS: Array[String] = [
	"clue_cafe_receipt",
	"clue_clinic_notice",
	"clue_van_manifest",
	"clue_gate_scanner",
]
const NPC_IDS: Array[String] = ["lira", "ban"]

const PORTRAIT_LIRA := "res://assets/portraits/contact_lira.png"
const PORTRAIT_BAN := "res://assets/portraits/contact_ban.png"
const PORTRAIT_PHONE := "res://assets/portraits/phone.png"

const PHONE_LOG_ROWS := 4
## The deduction row stays on the Phone once recorded, even after later logs.
const PINNED_LOG_KEY := "log.mismatch"

const START_MINUTES := 20 * 60 + 30
const MINUTES_PER_INSPECTION := 1
const MINUTES_PER_TALK := 2

var lang: String = "uk"
var discovered_clues: Array[String] = []
var facts: Dictionary = {}
var talked_lira: bool = false
var talked_ban: bool = false
var case_accepted: bool = false
var ban_cooperated: bool = false
var case_ready: bool = false
var phone_logs: Array[Dictionary] = []
var clock_minutes: int = START_MINUTES

# key -> [en, uk]
var _copy: Dictionary = {}


func _init() -> void:
	_copy = _build_copy()
	_log("SYS", "log.registry")
	_log("LOG", "log.start")


# --- Language -----------------------------------------------------------

func set_language(code: String) -> void:
	var next := "en" if code == "en" else "uk"
	if next == lang:
		return
	lang = next
	language_changed.emit(lang)
	state_changed.emit()


func toggle_language() -> void:
	set_language("en" if lang == "uk" else "uk")


func t(key: String) -> String:
	if not _copy.has(key):
		push_warning("DialogueStore: missing copy key '%s'" % key)
		return key
	var pair: Array = _copy[key]
	return String(pair[0] if lang == "en" else pair[1])


func get_clock_text() -> String:
	return "%02d:%02d" % [floori(clock_minutes / 60.0), clock_minutes % 60]


# --- World labels --------------------------------------------------------

func get_label(interact_id: String) -> String:
	var key := "label.%s" % interact_id
	return t(key) if _copy.has(key) else interact_id


func get_verb(kind: String) -> String:
	match kind:
		"talk", "npc", "person":
			return t("verb.talk")
		_:
			return t("verb.inspect")


func get_kind(interact_id: String) -> String:
	return "talk" if NPC_IDS.has(interact_id) else "inspect"


func is_inspected(interact_id: String) -> bool:
	if interact_id == "lira":
		return talked_lira
	if interact_id == "ban":
		return talked_ban
	return discovered_clues.has(interact_id)


# --- Interactions --------------------------------------------------------

func begin_interaction(interact_id: String) -> Dictionary:
	if CLUE_IDS.has(interact_id):
		return _inspect_clue(interact_id)
	if interact_id == "lira":
		return _lira_open()
	if interact_id == "ban":
		return _ban_open()
	push_warning("DialogueStore: unknown interactable '%s'" % interact_id)
	return {}


func choose(interact_id: String, choice_id: String) -> Dictionary:
	if CLUE_IDS.has(interact_id):
		return _close("")
	if interact_id == "lira":
		return _lira_choose(choice_id)
	if interact_id == "ban":
		return _ban_choose(choice_id)
	return _close("")


# --- Clues ---------------------------------------------------------------

func _inspect_clue(clue_id: String) -> Dictionary:
	var lines: Array[String] = []
	for i in range(1, 4):
		var key := "%s.line%d" % [clue_id, i]
		if _copy.has(key):
			lines.append(t(key))
	var gesture := ""
	var first_time := not discovered_clues.has(clue_id)
	if first_time:
		discovered_clues.append(clue_id)
		clock_minutes += MINUTES_PER_INSPECTION
		_log("LOG", "%s.log" % clue_id)
		clue_discovered.emit(clue_id)
		if clue_id == "clue_gate_scanner":
			facts["gate_window_2130"] = true
		if _has_bay04_mismatch() and not facts.has("bay04_mismatch"):
			facts["bay04_mismatch"] = true
			_log("CHECK", "log.mismatch")
		_update_case_ready()
		state_changed.emit()
	else:
		gesture = t("clue.already")
	return {
		"id": clue_id,
		"speaker": get_label(clue_id),
		"role": t("%s.role" % clue_id),
		"portrait_path": "",
		"gesture": gesture,
		"lines": lines,
		"choices": [_choice("close", t("choice.put_back"))],
		"kind": "inspect",
	}


func _has_bay04_mismatch() -> bool:
	return discovered_clues.has("clue_van_manifest") and discovered_clues.has("clue_clinic_notice")


# --- Lira ----------------------------------------------------------------

func _lira_open() -> Dictionary:
	var gesture_key := "lira.first.gesture"
	var line_keys: Array[String] = ["lira.first.say1", "lira.first.say2"]
	if talked_lira:
		gesture_key = "lira.return.gesture"
		line_keys = ["lira.return.accepted" if case_accepted else "lira.return.waiting"]
	if not talked_lira:
		talked_lira = true
		_log("LOG", "log.lira_met")
		state_changed.emit()
	return _lira_view(gesture_key, line_keys)


func _lira_choose(choice_id: String) -> Dictionary:
	match choice_id:
		"read_people":
			if facts.has("lira_stakes"):
				return _lira_view("", ["lira.read.done"])
			facts["lira_stakes"] = true
			clock_minutes += MINUTES_PER_TALK
			_log("LOG", "log.lira_stakes")
			state_changed.emit()
			return _lira_view("lira.read.gesture", ["lira.read.say1", "lira.read.say2"])
		"evidence":
			var evidence := _lira_evidence()
			if evidence.is_empty() or facts.has("lira_contradiction"):
				return _lira_view("", ["lira.read.done"])
			facts["lira_contradiction"] = evidence
			clock_minutes += MINUTES_PER_TALK
			_log("CHECK", "log.lira_contradiction")
			state_changed.emit()
			if evidence == "clue_van_manifest":
				return _lira_view("lira.evidence.van.gesture", ["lira.evidence.van.say1", "lira.evidence.van.say2"])
			return _lira_view("lira.evidence.notice.gesture", ["lira.evidence.notice.say1", "lira.evidence.notice.say2"])
		"accept":
			if case_accepted:
				return _lira_view("", ["lira.return.accepted"])
			case_accepted = true
			clock_minutes += MINUTES_PER_TALK
			_log("CHECK", "log.case_accepted")
			_update_case_ready()
			state_changed.emit()
			return _lira_view("lira.accept.gesture", ["lira.accept.say1", "lira.accept.say2"])
		_:
			return _close("toast.lira_left" if case_accepted else "")


func _lira_evidence() -> String:
	if discovered_clues.has("clue_van_manifest"):
		return "clue_van_manifest"
	if discovered_clues.has("clue_clinic_notice"):
		return "clue_clinic_notice"
	return ""


func _lira_view(gesture_key: String, line_keys: Array[String]) -> Dictionary:
	var choices: Array[Dictionary] = []
	choices.append(_choice("read_people", t("lira.choice.read"), t("tag.read_people"), "ability", facts.has("lira_stakes")))
	var evidence := _lira_evidence()
	var told := facts.has("lira_contradiction")
	if told:
		evidence = String(facts["lira_contradiction"])
	if evidence == "clue_van_manifest":
		choices.append(_choice("evidence", t("lira.choice.van"), t("tag.bay04"), "clue", told))
	elif evidence == "clue_clinic_notice":
		choices.append(_choice("evidence", t("lira.choice.notice"), t("tag.notice"), "clue", told))
	if not case_accepted:
		choices.append(_choice("accept", t("lira.choice.accept")))
	choices.append(_choice("leave", t("lira.choice.going") if case_accepted else t("lira.choice.later")))
	return _view("lira", PORTRAIT_LIRA, gesture_key, line_keys, choices)


# --- Ban -----------------------------------------------------------------

func _ban_open() -> Dictionary:
	var gesture_key := "ban.first.gesture"
	var line_keys: Array[String] = ["ban.first.say1"]
	if talked_ban:
		gesture_key = "ban.return.gesture"
		line_keys = ["ban.return.cooperating" if ban_cooperated else "ban.return.waiting"]
	if not talked_ban:
		talked_ban = true
		_log("LOG", "log.ban_met")
		_update_case_ready()
		state_changed.emit()
	return _ban_view(gesture_key, line_keys)


func _ban_choose(choice_id: String) -> Dictionary:
	match choice_id:
		"negotiate":
			if facts.has("ban_gate_window"):
				return _ban_view("", ["ban.return.cooperating" if ban_cooperated else "ban.return.waiting"])
			facts["ban_gate_window"] = true
			clock_minutes += MINUTES_PER_TALK
			_log("LOG", "log.ban_window")
			_update_case_ready()
			state_changed.emit()
			return _ban_view("ban.negotiate.gesture", ["ban.negotiate.say1", "ban.negotiate.say2"])
		"evidence":
			var evidence := _ban_evidence()
			if evidence.is_empty() or ban_cooperated:
				return _ban_view("", ["ban.return.cooperating"])
			ban_cooperated = true
			facts["ban_evidence"] = evidence
			clock_minutes += MINUTES_PER_TALK
			_log("CHECK", "log.ban_cooperated")
			_update_case_ready()
			state_changed.emit()
			if evidence == "clue_van_manifest":
				return _ban_view("ban.evidence.van.gesture", ["ban.evidence.van.say1", "ban.evidence.van.say2"])
			return _ban_view("ban.evidence.scanner.gesture", ["ban.evidence.scanner.say1", "ban.evidence.scanner.say2"])
		_:
			return _close("toast.ban_window" if ban_cooperated else "")


func _ban_evidence() -> String:
	if discovered_clues.has("clue_van_manifest"):
		return "clue_van_manifest"
	if discovered_clues.has("clue_gate_scanner"):
		return "clue_gate_scanner"
	return ""


func _ban_view(gesture_key: String, line_keys: Array[String]) -> Dictionary:
	var choices: Array[Dictionary] = []
	choices.append(_choice("negotiate", t("ban.choice.negotiate"), t("tag.negotiate"), "ability", facts.has("ban_gate_window")))
	var evidence := _ban_evidence()
	if ban_cooperated:
		evidence = String(facts.get("ban_evidence", evidence))
	if evidence == "clue_van_manifest":
		choices.append(_choice("evidence", t("ban.choice.van"), t("tag.bay04"), "clue", ban_cooperated))
	elif evidence == "clue_gate_scanner":
		choices.append(_choice("evidence", t("ban.choice.scanner"), t("tag.scanner"), "clue", ban_cooperated))
	choices.append(_choice("leave", t("ban.choice.later")))
	return _view("ban", PORTRAIT_BAN, gesture_key, line_keys, choices)


# --- Case progression ----------------------------------------------------

func _update_case_ready() -> void:
	if case_ready:
		return
	# Knowledge, not flags: the player must hold the Bay 04 proof (what) and
	# the 21:30 gate window (how) before the case can move.
	var knows_bay04 := discovered_clues.has("clue_van_manifest")
	var knows_window := discovered_clues.has("clue_gate_scanner") or facts.has("gate_window_2130") \
		or facts.has("ban_gate_window") or ban_cooperated
	if case_accepted and knows_bay04 and knows_window:
		case_ready = true
		_log("CHECK", "log.case_ready")


# --- Phone ---------------------------------------------------------------

func get_phone_snapshot() -> Dictionary:
	var clues: Array[Dictionary] = []
	for clue_id in CLUE_IDS:
		var found := discovered_clues.has(clue_id)
		clues.append({
			"id": clue_id,
			"found": found,
			"title": get_label(clue_id) if found else t("phone.clue_missing"),
			"note": t("%s.note" % clue_id) if found else "",
		})
	var contacts: Array[Dictionary] = [
		{
			"id": "lira",
			"name": get_label("lira"),
			"portrait_path": PORTRAIT_LIRA,
			"met": talked_lira,
			"state": t(_lira_state_key()),
		},
		{
			"id": "ban",
			"name": get_label("ban"),
			"portrait_path": PORTRAIT_BAN,
			"met": talked_ban,
			"state": t(_ban_state_key()),
		},
	]
	var logs: Array[Dictionary] = []
	for i in _phone_log_rows():
		var entry: Dictionary = phone_logs[i]
		logs.append({
			"tag": entry["tag"],
			"time": entry["time"],
			"text": String(entry["en"] if lang == "en" else entry["uk"]),
			"pinned": String(entry.get("key", "")) == PINNED_LOG_KEY,
		})
	return {
		"title": t("phone.case_title"),
		"status": t(_case_status_key()),
		"clues": clues,
		"contacts": contacts,
		"logs": logs,
		"clue_count": discovered_clues.size(),
		"clue_total": CLUE_IDS.size(),
		"portrait_path": PORTRAIT_PHONE,
		"case_ready": case_ready,
	}


## Indices of the Phone log rows: the latest PHONE_LOG_ROWS entries, except
## that the latest Bay 04 mismatch keeps the first row once it would scroll
## out. Always chronological and never more than PHONE_LOG_ROWS rows.
func _phone_log_rows() -> Array[int]:
	var rows: Array[int] = []
	var start := maxi(0, phone_logs.size() - PHONE_LOG_ROWS)
	var pinned := -1
	for i in range(phone_logs.size() - 1, -1, -1):
		if String(phone_logs[i].get("key", "")) == PINNED_LOG_KEY:
			pinned = i
			break
	if pinned >= 0 and pinned < start:
		rows.append(pinned)
		start += 1
	for i in range(start, phone_logs.size()):
		rows.append(i)
	return rows


func _case_status_key() -> String:
	if case_ready:
		return "status.ready"
	if case_accepted:
		return "status.accepted"
	return "status.open"


func _lira_state_key() -> String:
	if case_accepted:
		return "contact.lira.accepted"
	if talked_lira:
		return "contact.lira.met"
	return "contact.lira.waiting"


func _ban_state_key() -> String:
	if ban_cooperated:
		return "contact.ban.cooperating"
	if facts.has("ban_gate_window"):
		return "contact.ban.window"
	if talked_ban:
		return "contact.ban.met"
	return "contact.ban.unmet"


# --- Helpers -------------------------------------------------------------

func _view(id: String, portrait: String, gesture_key: String, line_keys: Array[String], choices: Array[Dictionary]) -> Dictionary:
	var lines: Array[String] = []
	for key in line_keys:
		lines.append(t(key))
	return {
		"id": id,
		"speaker": get_label(id),
		"role": t("%s.role" % id),
		"portrait_path": portrait,
		"gesture": t(gesture_key) if not gesture_key.is_empty() else "",
		"lines": lines,
		"choices": choices,
		"kind": "talk",
	}


func _choice(id: String, text: String, tag_label: String = "", tag_kind: String = "", used: bool = false) -> Dictionary:
	return {
		"id": id,
		"text": text,
		"tag_label": tag_label,
		"tag_kind": tag_kind,
		"tag_lit": not tag_label.is_empty() and not used,
		"used": used,
	}


func _close(toast_key: String) -> Dictionary:
	# The HUD translates toast_key when it shows the toast, so a queued toast
	# follows a later UK/EN switch. "toast" stays for older callers.
	return {"close": true, "toast_key": toast_key, "toast": t(toast_key) if not toast_key.is_empty() else ""}


func _log(tag: String, key: String) -> void:
	var pair: Array = _copy[key]
	var entry := {
		"tag": tag,
		"key": key,
		"en": String(pair[0]),
		"uk": String(pair[1]),
		"time": get_clock_text(),
	}
	phone_logs.append(entry)
	phone_log_added.emit(entry)


## Every string pair (EN, UK) the corner uses. Used by the headless audit.
func get_all_copy() -> Dictionary:
	return _copy


func _build_copy() -> Dictionary:
	return {
		# Labels and verbs
		"label.lira": ["Lira", "Ліра"],
		"label.ban": ["Ban", "Бан"],
		"label.clue_cafe_receipt": ["Pharmacy receipt", "Аптечний чек"],
		"label.clue_clinic_notice": ["Clinic notice", "Оголошення клініки"],
		"label.clue_van_manifest": ["Van manifest", "Накладна фургона"],
		"label.clue_gate_scanner": ["Gate scanner", "Сканер брами"],
		"verb.talk": ["Talk", "Говорити"],
		"verb.inspect": ["Inspect", "Оглянути"],
		"lira.role": ["Clinic · Kissa 08 awning", "Клініка · навіс Kissa 08"],
		"ban.role": ["Courier · HIDZU booth", "Кур’єр · будка HIDZU"],

		# Ability and evidence tags
		"tag.read_people": ["Read People", "Читати людей"],
		"tag.negotiate": ["Negotiate", "Перемовини"],
		"tag.bay04": ["Bay 04 Log", "Відомість №4"],
		"tag.notice": ["Clinic Notice", "Оголошення клініки"],
		"tag.scanner": ["Gate Scanner", "Сканер брами"],

		# Clues
		"clue_cafe_receipt.role": ["Inspect · Kissa 08 counter", "Огляд · стійка Kissa 08"],
		"clue_cafe_receipt.line1": [
			"A pharmacy receipt on the counter, folded into half a paper crane. Somebody stopped at the wings.",
			"Аптечний чек на стійці, складений у половину паперового журавлика. Хтось зупинився на крилах.",
		],
		"clue_cafe_receipt.line2": [
			"Lot 041 · insulin · cold chain 2–8 °C. The clinic seal is stamped twice, the second time harder.",
			"Партія 041 · інсулін · холодовий ланцюг 2–8 °C. Печатку клініки поставлено двічі, вдруге — сильніше.",
		],
		"clue_cafe_receipt.note": ["Lot 041 · insulin · 2–8 °C", "Партія 041 · інсулін · 2–8 °C"],
		"clue_cafe_receipt.log": [
			"Pharmacy receipt: Lot 041, insulin, cold chain 2–8 °C. Clinic seal: twice.",
			"Аптечний чек: партія 041, інсулін, холодовий ланцюг 2–8 °C. Печатка клініки: двічі.",
		],

		"clue_clinic_notice.role": ["Inspect · Bus 18 shelter", "Огляд · зупинка автобуса 18"],
		"clue_clinic_notice.line1": [
			"A municipal notice taped inside the shelter glass, facing out, so the rain can read it first.",
			"Муніципальне оголошення, приклеєне зсередини до скла зупинки, лицем назовні, щоб дощ прочитав його першим.",
		],
		"clue_clinic_notice.line2": [
			"“Insulin dispensing is rationed until further notice. Lot 041: destruction certified by the warehouse. Thank you for your patience.”",
			"«Видачу інсуліну обмежено до подальших розпоряджень. Партія 041: знищення засвідчено складом. Дякуємо за терпіння.»",
		],
		"clue_clinic_notice.note": ["Lot 041 · “destroyed” · rationing", "Партія 041 · «знищено» · обмеження"],
		"clue_clinic_notice.log": [
			"Shelter notice: Lot 041 destroyed, warehouse self-certified. Insulin rationed.",
			"Оголошення на зупинці: партію 041 знищено, склад засвідчив сам. Інсулін обмежено.",
		],

		"clue_van_manifest.role": ["Inspect · HIDZU Bay 04", "Огляд · рампа HIDZU 04"],
		"clue_van_manifest.line1": [
			"A dispatch clipboard lies flat on the wet roof edge of the parked HIDZU van. The pen is tied to its steel clip with a bootlace.",
			"Диспетчерський планшет лежить на мокрому краю даху фургона HIDZU. Ручку прив’язано до сталевого затискача шнурком від черевика.",
		],
		"clue_van_manifest.line2": [
			"20:10 · Lot 041 · received, Receiving Bay 04 · logged at 4 °C.",
			"20:10 · Партія 041 · прийнято, рампа приймання 04 · зафіксовано 4 °C.",
		],
		"clue_van_manifest.line3": [
			"Received at 20:10. Somewhere in this city, the same box has already been certified destroyed.",
			"Прийнято о 20:10. Десь у цьому місті ту саму коробку вже засвідчили як знищену.",
		],
		"clue_van_manifest.note": ["20:10 · received · Bay 04", "20:10 · прийнято · рампа 04"],
		"clue_van_manifest.log": [
			"Van manifest: Lot 041 received at Bay 04, 20:10, 4 °C. Not destroyed.",
			"Накладна фургона: партію 041 прийнято на рампі 04 о 20:10, 4 °C. Не знищено.",
		],

		"clue_gate_scanner.role": ["Inspect · HIDZU gate registry", "Огляд · реєстр брами HIDZU"],
		"clue_gate_scanner.line1": [
			"The scanner post finds your face and considers it politely.",
			"Сканер на стовпчику знаходить твоє обличчя і ввічливо його обдумує.",
		],
		"clue_gate_scanner.line2": [
			"“Registry: UNTAGGED. Please present a verified name. Have a verified evening.”",
			"«Реєстр: БЕЗ ЗАПИСУ. Будь ласка, назвіть верифіковане ім’я. Верифікованого вам вечора.»",
		],
		"clue_gate_scanner.line3": [
			"Courier roster under the glass: KENTA, BAN · gate window closes 21:30.",
			"Під склом — графік кур’єрів: КЕНТА, БАН · вікно брами до 21:30.",
		],
		"clue_gate_scanner.note": ["Ban Kenta · window to 21:30", "Бан Кента · вікно до 21:30"],
		"clue_gate_scanner.log": [
			"Gate scanner: you, UNTAGGED. Courier Ban Kenta, window until 21:30.",
			"Сканер брами: ти — БЕЗ ЗАПИСУ. Кур’єр Бан Кента, вікно до 21:30.",
		],

		"clue.already": ["It says the same thing it said before.", "Тут написано те саме, що й минулого разу."],
		"choice.put_back": ["Put it back", "Покласти на місце"],

		# Lira
		"lira.first.gesture": [
			"She is folding a second pharmacy receipt into a crane. The first one is still on the café counter, unfinished.",
			"Вона складає ще один аптечний чек у журавлика. Перший так і лишився на стійці кав’ярні, недоробленим.",
		],
		"lira.first.say1": [
			"“HIDZU took us off the recipients list on Tuesday. They kept the insulin cold.”",
			"«У вівторок HIDZU викреслила нас зі списку отримувачів. А інсулін і далі тримає в холоді.»",
		],
		"lira.first.say2": [
			"“Lot 041. Eleven people need it before midnight. Their paperwork says it was destroyed.”",
			"«Партія 041. Одинадцятьом людям вона потрібна до півночі. У їхніх паперах написано, що її знищено.»",
		],
		"lira.return.gesture": [
			"The crane is finished now. She keeps it out of the rain with one hand.",
			"Журавлик уже готовий. Вона прикриває його від дощу долонею.",
		],
		"lira.return.waiting": [
			"“Eleven people. Midnight. I’m still here.”",
			"«Одинадцятеро людей. Північ. Я досі тут.»",
		],
		"lira.return.accepted": [
			"“The box is still in their cooler. They’re taking very good care of it. I need it here before midnight.”",
			"«Коробка досі в їхньому холодильнику. Там про неї дуже дбають. Мені вона потрібна тут, до півночі.»",
		],
		"lira.choice.read": ["“You keep checking the time.”", "«Ти весь час дивишся на годинник.»"],
		"lira.choice.van": ["“Bay 04 signed for Lot 041 at 20:10.”", "«Рампа 04 розписалася за партію 041 о 20:10.»"],
		"lira.choice.notice": [
			"“The shelter notice says Lot 041 was destroyed.”",
			"«На зупинці пишуть, що партію 041 знищено.»",
		],
		"lira.choice.accept": ["“I’ll get the insulin.”", "«Я дістану інсулін.»"],
		"lira.choice.going": ["“I’m going.”", "«Я пішов.»"],
		"lira.choice.later": ["“Not yet.”", "«Поки що ні.»"],
		"lira.read.gesture": [
			"Her thumb counts the names on the receipt and stops at the third one.",
			"Великим пальцем вона рахує імена на чеку й зупиняється на третьому.",
		],
		"lira.read.say1": [
			"“Eleven need it by midnight. Three of them won’t see morning without it.”",
			"«Одинадцятьом він потрібен до півночі. Троє без нього не доживуть до ранку.»",
		],
		"lira.read.say2": [
			"“I stopped saying that out loud on Tuesday.”",
			"«Я перестала казати це вголос у вівторок.»",
		],
		"lira.read.done": [
			"She has already told you more than she meant to.",
			"Вона вже сказала тобі більше, ніж збиралася.",
		],
		"lira.evidence.van.gesture": [
			"She reads the time off your phone and does not blink for a while.",
			"Вона читає час на твоєму телефоні й довго не кліпає.",
		],
		"lira.evidence.van.say1": [
			"“Received at ten past eight. Destroyed by the time they printed the notice.”",
			"«Прийнято о двадцятій десять. Знищено, поки друкували оголошення.»",
		],
		"lira.evidence.van.say2": [
			"“They’re very quick with paperwork. Less so with insulin.”",
			"«З паперами вони дуже спритні. З інсуліном — не дуже.»",
		],
		"lira.evidence.notice.gesture": [
			"She glances toward the shelter without turning her head.",
			"Вона дивиться в бік зупинки, не повертаючи голови.",
		],
		"lira.evidence.notice.say1": [
			"“Destroyed. They wrote it on glass so it wouldn’t get wet.”",
			"«Знищено. Написали на склі, щоб не намокло.»",
		],
		"lira.evidence.notice.say2": [
			"“The box is still somewhere cold. I’d bet my licence on it. What’s left of it.”",
			"«Коробка досі десь у холоді. Ставлю на це свою ліцензію. Те, що від неї лишилося.»",
		],
		"lira.accept.gesture": [
			"Lira nods once and sets the crane on the railing, wings toward the warehouse.",
			"Ліра раз киває і ставить журавлика на поруччя, крилами до складу.",
		],
		"lira.accept.say1": [
			"“The box is in their cooler, past the delivery post. The seal has our clinic number on it.”",
			"«Коробка в їхньому холодильнику, за постом доставки. На пломбі номер нашої клініки.»",
		],
		"lira.accept.say2": [
			"“Ban’s under the lamp by the HIDZU booth. His name gets you through the gate.”",
			"«Бан під ліхтарем біля будки HIDZU. Його ім’я проведе тебе крізь браму.»",
		],

		# Ban
		"ban.first.gesture": [
			"He waits by the HIDZU booth, wet lanyard tucked inside his collar, tapping the scanner slot with two fingers as if it owed him change.",
			"Він чекає біля будки HIDZU, мокрий бейдж заправлено під комір. Двома пальцями стукає по щілині сканера, ніби той винен йому решту.",
		],
		"ban.first.say1": [
			"“You’ve got no tag. The man at the gate is going to want a name, and he isn’t fussy whose.”",
			"«Мітки в тебе нема. Чоловік на брамі захоче ім’я, а чиє, він не перебирає.»",
		],
		"ban.return.gesture": [
			"He has pulled the badge out from under his collar twice and tucked it back. The scanner did not notice either time.",
			"Він двічі витягав бейдж з-під коміра й ховав назад. Сканер жодного разу не помітив.",
		],
		"ban.return.waiting": [
			"“Still no tag? The gate still wants a name.”",
			"«Досі без мітки? Брама й далі хоче ім’я.»",
		],
		"ban.return.cooperating": [
			"“My window closes at half past nine. Use the name before it goes cold.”",
			"«Моє вікно закривається о пів на десяту. Скористайся ім’ям, поки воно не вистигло.»",
		],
		"ban.choice.negotiate": ["“One delivery. Your name, my risk.”", "«Одна доставка. Твоє ім’я, мій ризик.»"],
		"ban.choice.van": [
			"“Bay 04 logged Lot 041 at 20:10. Somebody signed it off as destroyed.”",
			"«Рампа 04 прийняла партію 041 о 20:10. А хтось списав її як знищену.»",
		],
		"ban.choice.scanner": [
			"“The scanner keeps you on the roster till 21:30. It has me down as nobody.”",
			"«Сканер тримає тебе в графіку до 21:30. Мене він записав як нікого.»",
		],
		"ban.choice.later": ["“Later.”", "«Пізніше.»"],
		"ban.negotiate.gesture": [
			"He checks the booth before he answers, the way people check a stove.",
			"Перш ніж відповісти, він зиркає на будку — так перевіряють, чи вимкнена плита.",
		],
		"ban.negotiate.say1": [
			"“The gate signs couriers through until my window closes. Twenty-one thirty. After that my name’s just a name.”",
			"«Брама пропускає кур’єрів, поки не закриється моє вікно. Двадцять перша тридцять. Після цього моє ім’я — просто ім’я.»",
		],
		"ban.negotiate.say2": [
			"“If a camera sees you leave with a box, it’s my face they pull up. Remember that when you pick a door.”",
			"«Якщо камера побачить, як ти виходиш із коробкою, підтягнуть моє обличчя. Пам’ятай про це, коли обиратимеш двері.»",
		],
		"ban.evidence.van.gesture": [
			"He reads the clipboard photo twice, as if it might change its mind.",
			"Він двічі перечитує фото накладної, ніби та може передумати.",
		],
		"ban.evidence.van.say1": [
			"“I drove that van. Bay 04, ten past eight, four degrees. Nobody destroyed anything on my shift.”",
			"«Я вів той фургон. Рампа 04, двадцята десять, чотири градуси. На моїй зміні ніхто нічого не знищував.»",
		],
		"ban.evidence.van.say2": [
			"“Fine. Walk in behind my name. Bring the box out the way it went in: politely.”",
			"«Гаразд. Заходь під моїм ім’ям. Винось коробку так само, як її заносили: ввічливо.»",
		],
		"ban.evidence.scanner.gesture": [
			"He looks at the scanner post the way you look at a dog that bit someone else.",
			"Він дивиться на сканер так, як дивляться на пса, що вкусив когось іншого.",
		],
		"ban.evidence.scanner.say1": [
			"“It’s polite to everybody. Even nobody.”",
			"«Він з усіма ввічливий. Навіть із ніким.»",
		],
		"ban.evidence.scanner.say2": [
			"“Fine. Until half past nine, you’re me in a wet jacket. Don’t wave at the camera.”",
			"«Гаразд. До пів на десяту ти — це я в мокрій куртці. Камері не махай.»",
		],

		# Phone logs
		"log.registry": ["Registry: UNTAGGED.", "Реєстр: UNTAGGED."],
		"log.start": [
			"20:30 · HIDZU corner. Lira is waiting under the Kissa 08 awning.",
			"20:30 · Кут HIDZU. Ліра чекає під навісом Kissa 08.",
		],
		"log.lira_met": ["Lira: clinic delisted Tuesday. Lot 041, before midnight.", "Ліра: клініку викреслено у вівторок. Партія 041, до півночі."],
		"log.lira_stakes": ["Lira: three of eleven are critical before morning.", "Ліра: троє з одинадцяти — критичні до ранку."],
		"log.lira_contradiction": ["Lira briefed on the Lot 041 paperwork.", "Ліра знає про папери на партію 041."],
		"log.case_accepted": ["Case 01 accepted: Lot 041, before midnight.", "Справу 01 прийнято: партія 041, до півночі."],
		"log.ban_met": ["Ban Kenta: courier, HIDZU booth. Wants a reason.", "Бан Кента: кур’єр, будка HIDZU. Хоче причину."],
		"log.ban_window": ["Ban: courier window until 21:30. His name, his risk.", "Бан: вікно кур’єрів до 21:30. Його ім’я, його ризик."],
		"log.ban_cooperated": ["Ban: name lent for one delivery. Window: 21:30.", "Бан: позичив ім’я на одну доставку. Вікно: 21:30."],
		"log.mismatch": [
			"Mismatch: shelter says destroyed; Bay 04 says received 20:10.",
			"Розбіжність: на зупинці — знищено; рампа 04 — прийнято о 20:10.",
		],
		"log.case_ready": ["Case 01: enough to move. Gate window: 21:30.", "Справа 01: доказів досить. Вікно брами: 21:30."],

		# Phone card
		"phone.title": ["Phone", "Телефон"],
		"phone.case_title": ["Case 01 · Lot 041", "Справа 01 · Партія 041"],
		"phone.clues": ["Clues", "Докази"],
		"phone.contacts": ["Contacts", "Контакти"],
		"phone.log": ["Log", "Журнал"],
		"phone.close": ["Close", "Закрити"],
		"phone.clue_missing": ["Not found yet", "Ще не знайдено"],
		"status.open": ["Lira is waiting under the Kissa 08 awning.", "Ліра чекає під навісом Kissa 08."],
		"status.accepted": ["Find where Lot 041 actually went.", "З’ясуй, куди насправді поділася партія 041."],
		"status.ready": ["Bay 04 has the box the city calls destroyed.", "На рампі 04 — коробка, яку місто вважає знищеною."],
		"contact.lira.waiting": ["Under the Kissa 08 awning", "Під навісом Kissa 08"],
		"contact.lira.met": ["Waiting for an answer", "Чекає на відповідь"],
		"contact.lira.accepted": ["Case accepted · before midnight", "Справу прийнято · до півночі"],
		"contact.ban.unmet": ["By the HIDZU booth", "Біля будки HIDZU"],
		"contact.ban.met": ["Wants a reason", "Хоче причину"],
		"contact.ban.window": ["Window until 21:30", "Вікно до 21:30"],
		"contact.ban.cooperating": ["Name lent · until 21:30", "Ім’я позичено · до 21:30"],

		# Dock, status and pause
		"dock.highlight": ["Highlight", "Підсвітка"],
		"dock.phone": ["Phone", "Телефон"],
		"dock.umbrella": ["Umbrella", "Парасоля"],
		"dock.menu": ["Menu", "Меню"],
		"status.place": ["HIDZU", "HIDZU"],
		"status.untagged": ["UNTAGGED", "UNTAGGED"],
		"pause.title": ["Paused", "Пауза"],
		"pause.master": ["Master", "Загальна"],
		"pause.music": ["Music", "Музика"],
		"pause.world": ["World & FX", "Світ і ефекти"],
		"pause.mute": ["Mute", "Вимкнути звук"],
		"pause.unmute": ["Sound on", "Увімкнути звук"],
		"pause.language": ["Language", "Мова"],
		"pause.resume": ["Resume", "Продовжити"],
		"dialogue.close": ["Close", "Закрити"],

		# Toasts
		"toast.clue": ["Recorded · %s", "Записано · %s"],
		"toast.case_ready": ["Case 01 · enough to move", "Справа 01 · доказів досить"],
		"toast.lira_left": ["Lot 041 · before midnight", "Партія 041 · до півночі"],
		"toast.ban_window": ["Ban’s name · until 21:30", "Ім’я Бана · до 21:30"],
		"toast.muted": ["Sound off", "Звук вимкнено"],
		"toast.unmuted": ["Sound on", "Звук увімкнено"],
	}
