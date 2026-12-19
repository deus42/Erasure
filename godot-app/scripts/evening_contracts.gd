class_name EveningContracts
extends RefCounted
## Frozen cross-track contract for Slice E1 (Full Evening 1: Lot 041).
## Read-only interface shared by E1-1 (simulation), E1-2 (street & router),
## E1-3a/b (interiors), E1-4 (HUD & audio), and E1-5b (integration wiring).

enum InteractionResult {
	MODAL,
	INSTANT,
	TRANSITION,
	DECLINED,
}

enum ParanoiaTier {
	CALM,
	TENSE,
	ON_EDGE,
	BREAKDOWN,
}

# Evening identifiers
const EVENING_1 := 1
const EVENING_2 := 2

# Scene identifiers
const SCENE_STREET := "street"
const SCENE_WAREHOUSE := "warehouse"
const SCENE_SAFEHOUSE := "safehouse"
const SCENE_AUDIT_OFFICE := "audit_office"

const SCENE_PATHS := {
	SCENE_STREET: "res://scenes/corner_main.tscn",
	SCENE_WAREHOUSE: "res://scenes/warehouse_main.tscn",
	SCENE_SAFEHOUSE: "res://scenes/safehouse_main.tscn",
	SCENE_AUDIT_OFFICE: "res://scenes/audit_office_main.tscn",
}

# Spawn anchor identifiers
const SPAWN_STREET_DEFAULT := "street_default"
const SPAWN_STREET_FROM_GATE := "street_from_gate"
const SPAWN_STREET_FROM_HATCH := "street_from_hatch"
const SPAWN_STREET_FROM_EMERGENCY := "street_from_emergency"
const SPAWN_STREET_FROM_SAFEHOUSE := "street_from_safehouse"
const SPAWN_STREET_FROM_AUDIT := "street_from_audit"
const SPAWN_STREET_BENCH := "street_bench"
const SPAWN_WAREHOUSE_FROM_GATE := "warehouse_from_gate"
const SPAWN_WAREHOUSE_FROM_HATCH := "warehouse_from_hatch"
const SPAWN_SAFEHOUSE_ENTRY := "safehouse_entry"
const SPAWN_AUDIT_ENTRY := "audit_entry"

# Street interactable identifiers
const ID_LIRA := "lira"
const ID_BAN := "ban"
const ID_NAILA := "npc_naila"
const ID_GUARD := "npc_guard"
const ID_AUDITOR := "npc_auditor"
const ID_RELIEF_COURIER := "npc_relief_courier"
const ID_CLUE_RECEIPT := "clue_cafe_receipt"
const ID_CLUE_NOTICE := "clue_clinic_notice"
const ID_CLUE_VAN := "clue_van_manifest"
const ID_CLUE_SCANNER := "clue_gate_scanner"
const ID_CAM_TERMINAL := "obj_cam_terminal"
const ID_SERVICE_HATCH := "obj_service_hatch"
const ID_SAFEHOUSE_DOOR := "door_safehouse"
const ID_DOOR_AUDIT_OFFICE := "door_audit_office"
const ID_VENDING_COFFEE := "obj_vending_coffee"
const ID_WAIT_BENCH := "obj_wait_bench"

# Warehouse interactable identifiers
const ID_STOREKEEPER := "npc_storekeeper"
const ID_COOLER := "obj_cooler_lot041"
const ID_CRATE_09 := "obj_crate_09"
const ID_BREAKER := "obj_breaker_panel"
const ID_COLD_IRON := "obj_cold_iron_desk"
const ID_DOOR_EMERGENCY := "door_emergency_exit"
const ID_DOOR_TO_STREET_GATE := "door_to_street_gate"
const ID_DOOR_TO_STREET_HATCH := "door_to_street_hatch"

# Audit Office interactable identifiers (Evening 2)
const ID_AUDIT_INTERCOM := "obj_audit_intercom"
const ID_STAMP_SAFE := "obj_stamp_safe"
const ID_AUDIT_LEDGER := "obj_audit_ledger"
const ID_DOOR_AUDIT_TO_STREET := "door_audit_to_street"

# Safehouse interactable identifiers
const ID_SAFEHOUSE_REST := "obj_safehouse_rest"
const ID_SAFEHOUSE_RESEARCH := "obj_safehouse_research"
const ID_SAFEHOUSE_RECONCILE := "obj_safehouse_reconcile"
const ID_DOOR_TO_STREET := "door_to_street"

# Canonical schedule timestamps (minutes since 00:00)
const TIME_START := 20 * 60 + 30        # 20:30 (1230)
const TIME_GATE_OPEN := 21 * 60         # 21:00 (1260)
const TIME_AUDIT_OPEN := 21 * 60 + 15   # 21:15 (1275)
const TIME_BAN_CLOSE := 21 * 60 + 30    # 21:30 (1290)
const TIME_CURFEW := 22 * 60            # 22:00 (1320)
const TIME_LAST_TRAIN := 23 * 60 + 30   # 23:30 (1410)
const TIME_AUDIT_CLOSE := 23 * 60 + 30  # 23:30 (1410)
const TIME_MIDNIGHT := 24 * 60          # 24:00 (1440)

# Ending identifiers (precedence: BREAKDOWN > CAPTURE > SUCCESS > BITTERSWEET > MIDNIGHT)
const ENDING_NONE := ""
const ENDING_BREAKDOWN := "breakdown"
const ENDING_CAPTURE := "capture"
const ENDING_SUCCESS := "success"
const ENDING_BITTERSWEET := "bittersweet"
const ENDING_MIDNIGHT := "midnight"

# Binary ability identifiers
const ABILITY_READ_PEOPLE := "read_people"
const ABILITY_NEGOTIATE := "negotiate"
const ABILITY_BLEND_IN := "blend_in"
const ABILITY_STEADY_VOICE := "steady_voice"
const ABILITY_TERMINAL_CRAFT := "terminal_craft"
const ABILITY_AUDIT_TRAIL := "audit_trail"

# Save & campaign default paths (QA overrides with --save-path / --campaign-path)
const DEFAULT_SAVE_PATH := "user://save_evening1.json"
const DEFAULT_SAVE_PATH_E2 := "user://save_evening2.json"
const DEFAULT_CAMPAIGN_PATH := "user://campaign_redacted.json"


static func default_save_path_for(evening_id: int) -> String:
	return DEFAULT_SAVE_PATH_E2 if evening_id == EVENING_2 else DEFAULT_SAVE_PATH


static func outcome(result: int, extra: Dictionary = {}) -> Dictionary:
	var payload := extra.duplicate()
	payload["result"] = result
	return payload


static func format_clock(minutes: int) -> String:
	var clamped := clampi(minutes, 0, TIME_MIDNIGHT)
	return "%02d:%02d" % [floori(clamped / 60.0), clamped % 60]
