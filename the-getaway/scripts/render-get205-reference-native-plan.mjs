import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  loadReferenceNativePlan,
  validateReferenceNativePlan,
} from './validate-get205-reference-native-plan.mjs';

const SVG_WIDTH = 2400;
const SVG_HEIGHT = 1600;
const MAP = { x: 110, y: 150, width: 1510, height: 1304 };
const X_SCALE = MAP.width / 44;
const Y_SCALE = MAP.height / 38;

const esc = (value) =>
  String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');

const sx = (x) => MAP.x + x * X_SCALE;
const sy = (y) => MAP.y + y * Y_SCALE;
const sw = (width) => width * X_SCALE;
const sh = (height) => height * Y_SCALE;

const rectFromBounds = (bounds, attrs = '') =>
  `<rect x="${sx(bounds.left).toFixed(2)}" y="${sy(bounds.top).toFixed(2)}" width="${sw(bounds.right - bounds.left).toFixed(2)}" height="${sh(bounds.bottom - bounds.top).toFixed(2)}" ${attrs}/>`;

const lineFromPoints = (from, to, attrs = '') =>
  `<line x1="${sx(from.x).toFixed(2)}" y1="${sy(from.y).toFixed(2)}" x2="${sx(to.x).toFixed(2)}" y2="${sy(to.y).toFixed(2)}" ${attrs}/>`;

const mapLabel = (text, x, y, className, attrs = '') =>
  `<text x="${sx(x).toFixed(2)}" y="${sy(y).toFixed(2)}" class="${className}" ${attrs}>${esc(text)}</text>`;

const boundsCentre = (bounds) => ({
  x: (bounds.left + bounds.right) / 2,
  y: (bounds.top + bounds.bottom) / 2,
});

const footer = (manifest) => `
  <text x="110" y="1550" class="footer">SOURCE · ${esc(manifest.authority.reference.path)} · SHA256 ${manifest.authority.reference.sha256.slice(0, 16)}…</text>
  <text x="2290" y="1550" class="footer footer-right">${manifest.id} · ${manifest.approval.dimensionedPlan.toUpperCase()}</text>`;

const baseStyles = `
  <style>
    text { font-family: Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; }
    .title { fill:#f5f7fb; font-size:35px; font-weight:800; letter-spacing:1px; }
    .subtitle { fill:#95a3b3; font-size:18px; font-weight:500; }
    .map-frame { fill:#071018; stroke:#31485d; stroke-width:2; }
    .grid-major { stroke:#1b2d3b; stroke-width:1.5; }
    .grid-minor { stroke:#111f2b; stroke-width:1; }
    .grid-label { fill:#607486; font-size:13px; }
    .route { fill:#173648; stroke:#5d8299; stroke-width:1.5; }
    .route-private { fill:#263545; stroke:#7890a2; stroke-width:1.5; }
    .route-sneak { fill:#142d32; stroke:#4a8b87; stroke-width:2; stroke-dasharray:8 5; }
    .space { fill:#1b4050; stroke:#5f8495; stroke-width:1.5; }
    .parcel { fill:#344555; stroke:#9aabba; stroke-width:1.5; }
    .parcel-life { fill:#3c4b58; }
    .parcel-service { fill:#2b4651; }
    .parcel-safehouse { fill:#394555; }
    .landmark { fill:#215f70; stroke:#81d7e4; stroke-width:3; }
    .parcel-id { fill:#eef3f7; font-size:12px; font-weight:700; text-anchor:middle; }
    .parcel-floors { fill:#a7b8c5; font-size:11px; font-weight:600; text-anchor:middle; }
    .route-label { fill:#b6d5e5; font-size:13px; font-weight:800; letter-spacing:.5px; text-anchor:middle; }
    .fixture { fill:#d4a85e; stroke:#ffe0a2; stroke-width:2; }
    .terminal { fill:#53c1cb; stroke:#b9f8ff; stroke-width:2; }
    .barrier { stroke:#ef5362; stroke-width:9; stroke-linecap:square; }
    .fence { stroke:#d95a64; stroke-width:4; stroke-dasharray:8 4; }
    .beacon { fill:#ff3c4d; stroke:#ffd1d5; stroke-width:2; }
    .sight { stroke:#f0c268; stroke-width:4; stroke-dasharray:14 8; marker-end:url(#arrow-amber); }
    .camera-ray { stroke:#7fd0e8; stroke-width:4; marker-end:url(#arrow-cyan); }
    .dim { stroke:#8094a7; stroke-width:1.5; marker-start:url(#arrow-grey); marker-end:url(#arrow-grey); }
    .dim-label { fill:#9eb0bf; font-size:13px; font-weight:700; text-anchor:middle; }
    .north { fill:#dfe9f2; font-size:18px; font-weight:800; text-anchor:middle; }
    .panel { fill:#0b151e; stroke:#2c4152; stroke-width:2; }
    .panel-title { fill:#f1f5f8; font-size:20px; font-weight:800; }
    .panel-kicker { fill:#67cad9; font-size:12px; font-weight:800; letter-spacing:1.4px; }
    .panel-body { fill:#aebdca; font-size:15px; }
    .panel-strong { fill:#eef4f8; font-size:16px; font-weight:800; }
    .panel-warn { fill:#f2c36a; font-size:15px; font-weight:800; }
    .legend-swatch { stroke:#d4e0e8; stroke-width:1; }
    .footer { fill:#687c8d; font-size:13px; font-weight:600; }
    .footer-right { text-anchor:end; }
    .anchor { fill:#f4f7fa; stroke:#081019; stroke-width:2; }
    .anchor-terminal { fill:#5bd4df; }
    .anchor-objective { fill:#f3c36c; }
    .anchor-hide { fill:#69a998; }
    .anchor-blend { fill:#be91df; }
    .anchor-proof { fill:#ff6978; }
    .anchor-index-number { fill:#071018; font-size:9px; font-weight:900; text-anchor:middle; dominant-baseline:central; }
    .anchor-index-entry { fill:#dfe8ef; font-size:11px; font-weight:650; }
    .probe-good { fill:#70c69f; stroke:#e0fff0; stroke-width:1.5; }
    .probe-bad { fill:#d66b72; stroke:#ffe0e2; stroke-width:1.5; }
    .probe-num { fill:#071018; font-size:10px; font-weight:900; text-anchor:middle; dominant-baseline:central; }
    .presence { fill:#f0c268; stroke:#fff1c9; stroke-width:1.5; }
  </style>`;

const defs = `
  <defs>
    <marker id="arrow-cyan" markerWidth="10" markerHeight="10" refX="8" refY="3" orient="auto" markerUnits="strokeWidth"><path d="M0,0 L0,6 L9,3 z" fill="#7fd0e8"/></marker>
    <marker id="arrow-amber" markerWidth="10" markerHeight="10" refX="8" refY="3" orient="auto" markerUnits="strokeWidth"><path d="M0,0 L0,6 L9,3 z" fill="#f0c268"/></marker>
    <marker id="arrow-grey" markerWidth="8" markerHeight="8" refX="4" refY="3" orient="auto" markerUnits="strokeWidth"><path d="M6,0 L0,3 L6,6" fill="none" stroke="#8094a7" stroke-width="1.2"/></marker>
  </defs>`;

const grid = () => {
  const lines = [];
  for (let x = 0; x <= 44; x += 2) {
    lines.push(`<line x1="${sx(x)}" y1="${MAP.y}" x2="${sx(x)}" y2="${MAP.y + MAP.height}" class="${x % 10 === 0 ? 'grid-major' : 'grid-minor'}"/>`);
    if (x % 5 === 0) lines.push(`<text x="${sx(x)}" y="${MAP.y - 12}" class="grid-label" text-anchor="middle">${x}</text>`);
  }
  for (let y = 0; y <= 38; y += 2) {
    lines.push(`<line x1="${MAP.x}" y1="${sy(y)}" x2="${MAP.x + MAP.width}" y2="${sy(y)}" class="${y % 10 === 0 ? 'grid-major' : 'grid-minor'}"/>`);
    if (y % 5 === 0) lines.push(`<text x="${MAP.x - 15}" y="${sy(y) + 5}" class="grid-label" text-anchor="end">${y}</text>`);
  }
  return lines.join('\n');
};

const routes = (manifest) => manifest.walkableSurfaces.map((surface) => {
  const className = surface.id.includes('sneak') || surface.id === 'route.service-alley'
    ? 'route-sneak'
    : surface.id === 'route.hidzu-private'
      ? 'route-private'
      : surface.id.startsWith('space.')
        ? 'space'
        : 'route';
  return rectFromBounds(surface.bounds, `class="${className}" data-route="${esc(surface.id)}"`);
}).join('\n');

const parcels = (manifest) => manifest.parcels.map((parcel) => {
  const centre = boundsCentre(parcel.bounds);
  const width = parcel.bounds.right - parcel.bounds.left;
  const className = parcel.id === 'hidzu.landmark'
    ? 'parcel landmark'
    : parcel.id.startsWith('life.')
      ? 'parcel parcel-life'
      : parcel.id.startsWith('safehouse.')
        ? 'parcel parcel-safehouse'
        : 'parcel parcel-service';
  const shortId = parcel.id.replace('life.', '').replace('service.', '').replace('safehouse.', '').replace('logistics.', '').replace('hidzu.', '');
  const label = width >= 3 ? shortId : shortId.replaceAll('-', '·');
  return `${rectFromBounds(parcel.bounds, `class="${className}" data-parcel="${esc(parcel.id)}"`)}
    ${mapLabel(label, centre.x, centre.y - 0.12, 'parcel-id')}
    ${mapLabel(`${parcel.floors}F`, centre.x, centre.y + 0.38, 'parcel-floors')}`;
}).join('\n');

const fixtures = (manifest) => manifest.fixtures.map((fixture) => {
  const bounds = fixture.bounds ?? {
    left: fixture.centre.x - fixture.dimensions.width / 2,
    top: fixture.centre.y - fixture.dimensions.depth / 2,
    right: fixture.centre.x + fixture.dimensions.width / 2,
    bottom: fixture.centre.y + fixture.dimensions.depth / 2,
  };
  return rectFromBounds(bounds, `class="${fixture.kind === 'terminal' ? 'terminal' : 'fixture'}" data-fixture="${esc(fixture.id)}"`);
}).join('\n');

const dimension = (from, to, text, labelPoint) => `${lineFromPoints(from, to, 'class="dim"')}${mapLabel(text, labelPoint.x, labelPoint.y, 'dim-label')}`;

const planHeader = (subtitle) => `
  <rect width="2400" height="1600" fill="#050b11"/>
  <text x="110" y="66" class="title">GET-205 · REFERENCE-NATIVE V6 · ${subtitle}</text>
  <text x="110" y="101" class="subtitle">Literal Reference 2 mission plan · 44 × 38 layout units · 1 unit = 3 m · north is decreasing y</text>`;

export const createDimensionedPlanSvg = (manifest) => {
  const gate = manifest.gate;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="2400" height="1600" viewBox="0 0 2400 1600" role="img" aria-label="GET-205 reference-native v6 dimensioned plan">
  ${baseStyles}
  ${defs}
  ${planHeader('DIMENSIONED PLAN')}
  <rect x="${MAP.x}" y="${MAP.y}" width="${MAP.width}" height="${MAP.height}" class="map-frame"/>
  ${grid()}
  ${routes(manifest)}
  ${parcels(manifest)}
  ${fixtures(manifest)}
  ${rectFromBounds(gate.guardBooth.bounds, 'class="fixture" data-gate="gate.guard-booth"')}
  ${lineFromPoints(gate.barrier.segment.from, gate.barrier.segment.to, 'class="barrier" data-gate="gate.hidzu.public"')}
  ${gate.frontageFence.map((segment) => lineFromPoints(segment.from, segment.to, 'class="fence"')).join('\n')}
  ${gate.beacons.map(({ point }) => `<circle cx="${sx(point.x)}" cy="${sy(point.y)}" r="9" class="beacon"/>`).join('\n')}
  ${lineFromPoints(gate.sightCorridor.from, gate.sightCorridor.to, 'class="sight"')}
  ${mapLabel('6.5u CLEAR GLANCE', 23.25, 19.1, 'dim-label', 'text-anchor="start"')}
  ${dimension({ x: 4, y: 25.2 }, { x: 23, y: 25.2 }, '19u · LIFE STREET', { x: 13.5, y: 25.8 })}
  ${dimension({ x: 17.2, y: 5.5 }, { x: 17.2, y: 15.8 }, '10.3u · PRIVATE CORRIDOR LENGTH', { x: 15.35, y: 10.9 })}
  ${dimension({ x: 17.2, y: 15.8 }, { x: 17.2, y: 23.5 }, '7.7u · PUBLIC CORRIDOR LENGTH', { x: 15.45, y: 19.9 })}
  ${dimension({ x: 21.5, y: 24.9 }, { x: 24.5, y: 24.9 }, '3.0u · STREET BAND WIDTH', { x: 23, y: 25.5 })}
  ${dimension({ x: 34.2, y: 5.5 }, { x: 34.2, y: 30 }, '24.5u · SERVICE SPINE', { x: 36, y: 18 })}
  <circle cx="${sx(23)}" cy="${sy(22)}" r="13" fill="#f4f7fa" stroke="#071018" stroke-width="4"/>
  ${mapLabel('JUNCTION', 23, 21.55, 'route-label')}
  ${mapLabel('LIFE STREET', 11.5, 22.25, 'route-label')}
  ${mapLabel('HIDZU PUBLIC', 23, 19.2, 'route-label', 'transform="rotate(-90 '+sx(23)+' '+sy(19.2)+')"')}
  ${mapLabel('HIDZU PRIVATE · RESTRICTED', 23, 10.5, 'route-label', 'transform="rotate(-90 '+sx(23)+' '+sy(10.5)+')"')}
  ${mapLabel('SNEAK SEAM', 27.2, 19.7, 'route-label')}
  ${mapLabel('SAFEHOUSE', 18, 34, 'route-label')}
  <g aria-label="north arrow"><line x1="1480" y1="245" x2="1480" y2="180" class="camera-ray"/><text x="1480" y="168" class="north">N · −Y</text></g>
  <g aria-label="camera approach"><line x1="${sx(4)}" y1="${sy(37)}" x2="${sx(18)}" y2="${sy(25)}" class="camera-ray"/><text x="${sx(5)}" y="${sy(35.8)}" class="route-label" text-anchor="start">CAMERA · SW → NE</text></g>
  <g aria-label="Reference 2 arm mapping">
    <line x1="${sx(23)}" y1="${sy(22)}" x2="${sx(15)}" y2="${sy(18)}" class="camera-ray"/>
    ${mapLabel('REFERENCE 2 · LIFE ARM', 14.6, 17.55, 'route-label')}
    <line x1="${sx(23)}" y1="${sy(22)}" x2="${sx(28)}" y2="${sy(14)}" class="camera-ray"/>
    ${mapLabel('REFERENCE 2 · HIDZU ARM', 28.8, 13.65, 'route-label')}
    <line x1="${sx(23)}" y1="${sy(22)}" x2="${sx(23)}" y2="${sy(27)}" class="camera-ray"/>
    ${mapLabel('PLAYER APPROACH', 24.15, 27.25, 'route-label', 'text-anchor="start"')}
  </g>

  <rect x="1660" y="150" width="630" height="330" rx="8" class="panel"/>
  <text x="1694" y="188" class="panel-kicker">REFERENCE 2 DECODE · REFERENCE-NATIVE SKELETON</text>
  <text x="1694" y="226" class="panel-title">One mission scene, not four blocks</text>
  <text x="1694" y="266" class="panel-body">• up-left: transit · café · public life</text>
  <text x="1694" y="296" class="panel-body">• up-right: HIDZU tower · checkpoint</text>
  <text x="1694" y="326" class="panel-body">• safehouse extends south, behind the camera</text>
  <text x="1694" y="356" class="panel-body">• one eastern seam bypasses the barrier</text>
  <text x="1694" y="398" class="panel-strong">27 parcels · one 10F landmark · no plaza voids</text>
  <text x="1694" y="435" class="panel-warn">Plan approved · neutral greybox authorized</text>

  <rect x="1660" y="510" width="630" height="360" rx="8" class="panel"/>
  <text x="1694" y="548" class="panel-kicker">ISOMETRIC CAMERA DERIVATION</text>
  <text x="1694" y="586" class="panel-title">45° azimuth · 30° elevation · 1440 × 900</text>
  <text x="1694" y="626" class="panel-body">Plan projection used to prove street directions:</text>
  <text x="1694" y="660" class="panel-strong">screen x = x − y</text>
  <text x="1694" y="692" class="panel-strong">screen y = 0.5 × (x + y)</text>
  <line x1="1770" y1="795" x2="1698" y2="750" class="camera-ray"/>
  <text x="1810" y="800" class="panel-strong">LIFE STREET → UP-LEFT</text>
  <line x1="1770" y1="795" x2="1842" y2="750" class="camera-ray"/>
  <text x="1865" y="755" class="panel-strong">HIDZU STREET → UP-RIGHT</text>
  <text x="1694" y="842" class="panel-warn">Exact target + scale freeze after raw greybox approval</text>

  <rect x="1660" y="900" width="630" height="430" rx="8" class="panel"/>
  <text x="1694" y="938" class="panel-kicker">LOAD-BEARING MISSION READ</text>
  <text x="1694" y="978" class="panel-strong">DESTINATION</text><text x="1880" y="978" class="panel-body">HIDZU tower above gate</text>
  <text x="1694" y="1014" class="panel-strong">OBSTACLE</text><text x="1880" y="1014" class="panel-body">barrier across private street</text>
  <text x="1694" y="1050" class="panel-strong">BLEND</text><text x="1880" y="1050" class="panel-body">transit shelter + café</text>
  <text x="1694" y="1086" class="panel-strong">HACK</text><text x="1880" y="1086" class="panel-body">three visible terminal fixtures</text>
  <text x="1694" y="1122" class="panel-strong">SNEAK</text><text x="1880" y="1122" class="panel-body">east seam to service entry</text>
  <rect x="1694" y="1175" width="22" height="22" class="route legend-swatch"/><text x="1732" y="1193" class="panel-body">public route / space</text>
  <rect x="1694" y="1210" width="22" height="22" class="route-sneak legend-swatch"/><text x="1732" y="1228" class="panel-body">shadow bypass / service seam</text>
  <rect x="1694" y="1245" width="22" height="22" class="landmark legend-swatch"/><text x="1732" y="1263" class="panel-body">one dominant HIDZU landmark</text>
  <line x1="1694" y1="1298" x2="1718" y2="1298" class="barrier"/><text x="1732" y="1304" class="panel-body">closed/open gameplay barrier</text>
  ${footer(manifest)}
  </svg>`;
};

const anchorClass = (id) => {
  if (id === 'proof.hero.approach') return 'anchor anchor-proof';
  if (id.startsWith('terminal.')) return 'anchor anchor-terminal';
  if (id.startsWith('objective.')) return 'anchor anchor-objective';
  if (id.startsWith('hide.')) return 'anchor anchor-hide';
  if (id.startsWith('blend.')) return 'anchor anchor-blend';
  return 'anchor';
};

export const createAnchorOverlaySvg = (manifest) => {
  const anchors = manifest.anchors.map((anchor, index) => {
    return `<g data-anchor="${esc(anchor.id)}">
      <circle cx="${sx(anchor.point.x)}" cy="${sy(anchor.point.y)}" r="7" class="${anchorClass(anchor.id)}"/>
      <text x="${sx(anchor.point.x)}" y="${sy(anchor.point.y)}" class="anchor-index-number">${String(index + 1).padStart(2, '0')}</text>
    </g>`;
  }).join('\n');
  const anchorIndex = manifest.anchors.map((anchor, index) => {
    const column = index < 15 ? 0 : 1;
    const row = index < 15 ? index : index - 15;
    const x = 1694 + column * 294;
    const y = 300 + row * 25;
    return `<text x="${x}" y="${y}" class="anchor-index-entry" data-anchor-index="${esc(anchor.id)}">${String(index + 1).padStart(2, '0')} · ${esc(anchor.id)} · ${anchor.point.x.toFixed(1)}, ${anchor.point.y.toFixed(1)}</text>`;
  }).join('\n');
  const probes = manifest.probes.static.map((probe) => `<g data-probe="${probe.number}">
    <circle cx="${sx(probe.point.x)}" cy="${sy(probe.point.y)}" r="11" class="${probe.expected.verdict === 'walkable' ? 'probe-good' : 'probe-bad'}"/>
    <text x="${sx(probe.point.x)}" y="${sy(probe.point.y)}" class="probe-num">${probe.number}</text>
  </g>`).join('\n');
  const presence = manifest.runtimePresence.map((slot) => `<circle cx="${sx(slot.point.x)}" cy="${sy(slot.point.y)}" r="6" class="presence" data-presence="${esc(slot.id)}"/>`).join('\n');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="2400" height="1600" viewBox="0 0 2400 1600" role="img" aria-label="GET-205 reference-native v6 anchor and probe overlay">
  ${baseStyles}
  ${defs}
  ${planHeader('ANCHOR + PROBE OVERLAY')}
  <rect x="${MAP.x}" y="${MAP.y}" width="${MAP.width}" height="${MAP.height}" class="map-frame"/>
  ${grid()}
  ${routes(manifest)}
  ${parcels(manifest)}
  ${fixtures(manifest)}
  ${rectFromBounds(manifest.gate.guardBooth.bounds, 'class="fixture"')}
  ${lineFromPoints(manifest.gate.barrier.segment.from, manifest.gate.barrier.segment.to, 'class="barrier"')}
  ${presence}
  ${anchors}
  ${probes}
  <rect x="1660" y="150" width="630" height="550" rx="8" class="panel"/>
  <text x="1694" y="188" class="panel-kicker">MISSION DATA</text>
  <text x="1694" y="228" class="panel-title">29 RELOCATED SEMANTIC ANCHORS</text>
  <text x="1694" y="267" class="panel-body">Numbered map markers resolve to this readable index.</text>
  ${anchorIndex}
  <text x="1694" y="675" class="panel-warn">Random NPC allocation: prohibited · seven authored slots only</text>

  <rect x="1660" y="730" width="630" height="280" rx="8" class="panel"/>
  <text x="1694" y="768" class="panel-kicker">REPLACEMENT FIXTURE</text>
  <text x="1694" y="808" class="panel-title">22 STATIC PROBES · 4 DYNAMIC CHECKS</text>
  <circle cx="1705" cy="850" r="11" class="probe-good"/><text x="1705" y="850" class="probe-num">1</text><text x="1732" y="856" class="panel-body">walkable</text>
  <circle cx="1870" cy="850" r="11" class="probe-bad"/><text x="1870" y="850" class="probe-num">15</text><text x="1897" y="856" class="panel-body">rejected</text>
  <text x="1694" y="900" class="panel-body">closed blocks · open crosses · sneak bypasses</text>
  <text x="1694" y="934" class="panel-body">Restart restores closed gate + spawn + verdicts</text>
  <text x="1694" y="978" class="panel-strong">3.0u street band width · 7.7u / 10.3u are lengths</text>

  <rect x="1660" y="1040" width="630" height="250" rx="8" class="panel"/>
  <text x="1694" y="1078" class="panel-kicker">CURRENT GATE STATE</text>
  <text x="1694" y="1118" class="panel-strong">Dimensioned plan · approved 2026-08-13</text>
  <text x="1694" y="1156" class="panel-body">Neutral raw greybox: authorized · camera provisional</text>
  <text x="1694" y="1188" class="panel-body">Facades / runtime / publication: blocked</text>
  <text x="1694" y="1230" class="panel-warn">OPEN-LAYOUT-007 remains open until greybox approval</text>
  <text x="1694" y="1264" class="panel-body">Clearance radius: 0.32 layout units</text>
  ${footer(manifest)}
  </svg>`;
};

const isDirectRun = () => {
  const ownPath = fileURLToPath(import.meta.url);
  return process.argv[1] && resolve(process.argv[1]) === ownPath;
};

const parseArgs = (args) => {
  const values = { manifest: null, outDir: null };
  for (let index = 0; index < args.length; index += 1) {
    if (args[index] === '--manifest') values.manifest = args[index + 1];
    if (args[index] === '--out-dir') values.outDir = args[index + 1];
  }
  return values;
};

if (isDirectRun()) {
  const repositoryRoot = resolve(import.meta.dirname, '../..');
  const args = parseArgs(process.argv.slice(2));
  const manifestPath = resolve(repositoryRoot, args.manifest ?? 'art/blender/get205/manifests/reference-native-v6.json');
  const manifest = loadReferenceNativePlan(manifestPath);
  const validation = validateReferenceNativePlan(manifest);
  if (!validation.valid) {
    throw new Error(`refusing to render invalid plan:\n${validation.errors.join('\n')}`);
  }
  const outputDirectory = resolve(repositoryRoot, args.outDir ?? 'art/references/get205/.generated/reference-native-v6-plan');
  mkdirSync(outputDirectory, { recursive: true });
  const planPath = resolve(outputDirectory, 'v6-reference-native-dimensioned-plan.svg');
  const overlayPath = resolve(outputDirectory, 'v6-reference-native-anchor-overlay.svg');
  writeFileSync(planPath, `${createDimensionedPlanSvg(manifest)}\n`);
  writeFileSync(overlayPath, `${createAnchorOverlaySvg(manifest)}\n`);
  process.stdout.write(`${JSON.stringify({ valid: true, planPath, overlayPath }, null, 2)}\n`);
}
