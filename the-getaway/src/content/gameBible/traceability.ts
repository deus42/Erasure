export type GameBibleDecisionCoverage = Record<string, string[]>;

const cover = (sectionId: string, ids: string[]): GameBibleDecisionCoverage =>
  Object.fromEntries(ids.map((id) => [id, [sectionId]]));

export const GAME_BIBLE_DECISION_COVERAGE: GameBibleDecisionCoverage = {
  ...cover('identity.overview', [
    'GDR-PROD-001', 'GDR-PROD-002', 'GDR-PROD-003', 'GDR-PROD-004', 'GDR-PROD-005',
  ]),
  ...cover('setting.overview', [
    'GDR-SET-001', 'GDR-SET-002', 'GDR-SET-003', 'GDR-SET-004',
    'GDR-SET-006', 'GDR-PC-004', 'GDR-PC-005',
  ]),
  ...cover('character.overview', ['GDR-PC-006']),
  ...cover('boundaries.see-also', ['GDR-CAMP-001']),
  ...cover('journey.in-play', [
    'GDR-MIS-001', 'GDR-MIS-002', 'GDR-MIS-003', 'GDR-MIS-004', 'GDR-MIS-005',
    'GDR-MIS-006', 'GDR-MIS-007', 'GDR-MIS-008', 'GDR-MIS-009', 'GDR-MIS-010',
  ]),
  ...cover('character.in-play', [
    'GDR-RPG-004', 'GDR-RPG-007', 'GDR-RPG-008', 'GDR-RPG-009', 'GDR-RPG-010',
  ]),
  ...cover('condition.in-play', [
    'GDR-HLT-004', 'GDR-PAR-001', 'GDR-PAR-003', 'GDR-PAR-004',
    'GDR-PAR-005', 'GDR-PAR-006', 'GDR-PAR-007', 'GDR-PAR-008',
  ]),
  ...cover('condition.recovery', ['GDR-FAIL-001', 'GDR-PAR-009']),
  ...cover('time.in-play', [
    'GDR-TIME-001', 'GDR-TIME-002', 'GDR-TIME-003', 'GDR-TIME-004',
  ]),
  ...cover('time.recovery', ['GDR-SAFE-001']),
  ...cover('time.overview', ['GDR-SAFE-003']),
  ...cover('movement.in-play', [
    'GDR-MOV-001', 'GDR-MOV-002', 'GDR-INT-001', 'GDR-INT-002', 'GDR-OBS-001', 'GDR-OBS-002',
    'GDR-SUP-006',
  ]),
  ...cover('surveillance.in-play', [
    'GDR-SUR-001', 'GDR-SUR-002', 'GDR-SUR-003', 'GDR-SUR-004', 'GDR-SUR-005',
    'GDR-SUR-006', 'GDR-SUR-007', 'GDR-SUR-008',
  ]),
  ...cover('surveillance.system-links', [
    'GDR-SUR-009', 'GDR-SUR-010', 'GDR-SUR-011', 'GDR-SUR-012', 'GDR-SUR-013',
    'GDR-CIV-001',
  ]),
  ...cover('stealth.in-play', [
    'GDR-STL-001', 'GDR-STL-002', 'GDR-STL-003', 'GDR-ESC-001', 'GDR-ESC-002',
    'GDR-CIV-002', 'GDR-CIV-003',
  ]),
  ...cover('narrative.in-play', ['GDR-DLG-001', 'GDR-DLG-002', 'GDR-DLG-003']),
  ...cover('knowledge.overview', ['GDR-FACT-001', 'GDR-FACT-002']),
  ...cover('narrative.system-links', [
    'GDR-GEO-001', 'GDR-GEO-002', 'GDR-GEO-003', 'GDR-GEO-004', 'GDR-GEO-005',
  ]),
  ...cover('hud.overview', ['GDR-UI-001', 'GDR-UI-004', 'GDR-UI-006', 'GDR-UI-008', 'GDR-UI-010']),
  ...cover('knowledge.in-play', [
    'GDR-UI-003', 'GDR-SOC-001', 'GDR-SOC-002', 'GDR-SOC-003',
  ]),
  ...cover('art.overview', [
    'GDR-ART-001', 'GDR-ART-005',
    'GDR-ART-011', 'GDR-ART-012', 'GDR-ART-013', 'GDR-ART-014', 'GDR-ART-016',
    'GDR-ART-019', 'GDR-ART-020', 'GDR-ART-021', 'GDR-ART-024',
    'GDR-SUP-001',
  ]),
  ...cover('hud.system-links', ['GDR-UI-007', 'GDR-UI-009']),
  ...cover('world.overview', ['GDR-SET-007']),
  ...cover('equivalence.in-play', ['GDR-AUD-001', 'GDR-AUD-002']),
};

export const NON_PLAYER_FACING_DECISIONS: Record<string, string> = {
  'GDR-SET-005': 'Leadership details still sitting in the specification review queue are not finalized player canon.',
  'GDR-ART-007': 'Source licensing and version-control boundaries are production governance.',
  'GDR-ART-015': 'Reference translation, source provenance, and evidence composition are internal art-production constraints.',
  'GDR-SUP-002': 'A superseded-evidence note about earlier building enlargement is internal design history.',
  'GDR-SUP-004': 'Registration of a historical art reference is internal audit data.',
  'GDR-GOV-001': 'Evidence hierarchy is acceptance governance, not game behavior.',
  'GDR-GOV-002': 'Specification precedence is repository governance.',
  'GDR-GOV-003': 'Document and ticket traceability is delivery governance.',
  'GDR-GOV-004': 'Recovery-archive protection is repository governance.',
  'GDR-GOV-005': 'Ticket retirement and blocker hygiene are tracker governance.',
  'GDR-GOV-006': 'Automated-versus-human evidence policy is delivery governance.',
  'GDR-GOV-007': 'The lifecycle of undecided values is internal specification governance.',
  'GDR-GOV-008': 'Canonical authoring and projection ownership is internal documentation governance.',
  'GDR-GOV-009': 'The lineage-references policy is documentation governance; the notes it mandates become player-facing content only when T7A ships them.',
  'GDR-GOV-011': 'AI Gamer and commit evidence policy is acceptance governance.',
  'GDR-GOV-012': 'Work-package structure and ownership are delivery governance.',
  'GDR-GOV-013': 'The rule that the Bible follows the playable build is documentation governance.',
};

/**
 * Block 1 (GDR-GOV-013): the Bible describes the build you play. Each Block 1
 * decision enters the Bible in the package that implements it; until then it is
 * listed here with that package.
 */
export const BLOCK1_PENDING_DECISIONS: Record<string, string> = {
  'GDR-TIME-005': 'B1-Y1',
  'GDR-TIME-006': 'B1-V2a, B1-A1',
  'GDR-TIME-007': 'B1-Y1, B1-Y2',
  'GDR-TIME-008': 'B1-Y1',
  'GDR-TIME-009': 'B1-Y1',
  'GDR-PAR-010': 'B1-Y1',
  'GDR-PAR-011': 'B1-V2a, B1-A1, B1-Y1, B1-Y2',
  'GDR-RPG-011': 'B1-Y1',
  'GDR-RPG-012': 'B1-Y1',
  'GDR-MIS-013': 'B1-Y1',
  'GDR-SUR-014': 'B1-Y1',
  'GDR-MIS-011': 'B1-Y1',
  'GDR-MIS-012': 'B1-E1, B1-V5',
  'GDR-MIS-014': 'B1-E1, B1-V5',
  'GDR-FAIL-002': 'B1-V5, B1-E1',
  'GDR-SAFE-002': 'B1-E1',
  'GDR-DLG-004': 'B1-V4',
  'GDR-DLG-005': 'B1-V4',
  'GDR-ART-025': 'B1-C1, B1-C2',
  'GDR-ART-026': 'B1-W2, B1-W3',
  'GDR-ART-027': 'B1-W2, B1-W3',
  'GDR-SET-008': 'B1-C0',
  'GDR-SET-009': 'B1-W3, B1-Y2',
  'GDR-SET-010': 'B1-V4',
  'GDR-SET-011': 'B1-V4, B1-V5',
  'GDR-SET-012': 'B1-V4, B1-V5',
  'GDR-SET-013': 'B1-V4',
  'GDR-SET-014': 'B1-C2, B1-W3, B1-Y2',
  'GDR-MOV-006': 'B1-Y1',
  'GDR-ESC-003': 'B1-Y1, B1-V4',
};

/**
 * Superseded decisions the build still plays. The Bible keeps describing them
 * until the replacing package lands and moves its coverage to the new decision.
 */
export const BLOCK1_SUPERSEDED_STILL_PLAYED: Record<string, string> = {
  'GDR-MIS-003': 'GDR-MIS-011',
  'GDR-MIS-010': 'GDR-MIS-012',
  'GDR-PAR-004': 'GDR-PAR-010',
  'GDR-TIME-003': 'GDR-TIME-009',
  'GDR-SAFE-001': 'GDR-SAFE-002',
  'GDR-CIV-003': 'GDR-SET-009',
  'GDR-ART-005': 'GDR-ART-025',
};
