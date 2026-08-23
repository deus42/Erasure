import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const repositoryRoot = resolve(import.meta.dirname, '../..');

const readJson = (path) => JSON.parse(readFileSync(path, 'utf8'));
const sha256 = (path) => createHash('sha256').update(readFileSync(path)).digest('hex');

const decodeGray = (path, width, height) => {
  const result = spawnSync('ffmpeg', [
    '-v', 'error', '-i', path,
    '-vf', `scale=${width}:${height}:flags=neighbor`,
    '-frames:v', '1', '-f', 'rawvideo', '-pix_fmt', 'gray', 'pipe:1',
  ], { encoding: null, maxBuffer: width * height + 1024 * 1024 });
  if (result.status !== 0 || result.stdout.length !== width * height) {
    throw new Error(`GET-205 source hero mask decode failed: ${path}`);
  }
  return result.stdout;
};

const maskIoU = (reference, candidate) => {
  let intersection = 0;
  let union = 0;
  for (let index = 0; index < reference.length; index += 1) {
    const a = reference[index] >= 128;
    const b = candidate[index] >= 128;
    if (a && b) intersection += 1;
    if (a || b) union += 1;
  }
  if (union === 0) throw new Error('GET-205 source hero masks have an empty union');
  return intersection / union;
};

const rectangleFor = (item) => ({
  left: item.position.x - item.size.x / 2,
  right: item.position.x + item.size.x / 2,
  top: item.position.y - item.size.y / 2,
  bottom: item.position.y + item.size.y / 2,
});

const overlaps = (a, b) =>
  a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;

const pointInPolygon = (point, polygon) => {
  let inside = false;
  for (let index = 0, previous = polygon.length - 1; index < polygon.length; previous = index++) {
    const a = polygon[index];
    const b = polygon[previous];
    const intersects = ((a.y > point.y) !== (b.y > point.y))
      && point.x < ((b.x - a.x) * (point.y - a.y)) / ((b.y - a.y) || Number.EPSILON) + a.x;
    if (intersects) inside = !inside;
  }
  return inside;
};

export const validateClutterContract = (manifest, layout) => {
  const errors = [];
  const required = new Set(manifest.phaseB.requiredCategories);
  const categories = new Set(manifest.phaseB.clutter.map(({ category }) => category));
  for (const category of required) {
    if (!categories.has(category)) errors.push(`missing clutter category ${category}`);
  }
  const routeBounds = layout.walkableSurfaces
    .filter(({ id }) => id.startsWith('route.'))
    .map(({ id, bounds }) => ({ id, ...bounds }));
  const anchors = new Map(layout.anchors.map((anchor) => [anchor.id, anchor]));
  const checks = [];
  for (const item of manifest.phaseB.clutter) {
    const itemErrors = [];
    if (!item.purpose || item.purpose.length < 12) itemErrors.push('missing concrete purpose');
    const overhead = item.category === 'catenary-wire';
    const attached = item.category === 'secondary-sign' || item.category === 'awning';
    const ownAnchor = item.ownAnchorId ? anchors.get(item.ownAnchorId) : undefined;
    if (item.ownAnchorId && !ownAnchor) itemErrors.push(`unknown own anchor ${item.ownAnchorId}`);
    if (!overhead && !attached && !ownAnchor) {
      const footprint = rectangleFor(item);
      const intersected = routeBounds.filter((route) => overlaps(footprint, route)).map(({ id }) => id);
      if (intersected.length) itemErrors.push(`intersects protected routes: ${intersected.join(', ')}`);
    }
    for (const anchor of layout.anchors) {
      if (anchor.id === item.ownAnchorId || overhead || attached) continue;
      const distance = Math.hypot(item.position.x - anchor.point.x, item.position.y - anchor.point.y);
      if (distance < Number(item.clearanceRadius) + Number(anchor.clearanceRadius)) {
        itemErrors.push(`enters anchor clearance ${anchor.id}`);
      }
    }
    for (const wedge of layout.projectionPreflight.visibilityWedges) {
      if (!pointInPolygon(item.position, wedge.polygon)) continue;
      const heightMeters = Number(item.position.z) + Number(item.size.z);
      const maximumMeters = Number(wedge.maximumIntersectingFloors) * 3;
      if (!overhead && heightMeters > maximumMeters) {
        itemErrors.push(`occludes visibility wedge ${wedge.id}`);
      }
    }
    if (overhead && Number(item.overheadClearance) < 4.3) {
      itemErrors.push('overhead clearance is below 4.3m');
    }
    checks.push({ id: item.id, category: item.category, errors: itemErrors, pass: itemErrors.length === 0 });
    errors.push(...itemErrors.map((error) => `${item.id}: ${error}`));
  }
  return {
    schemaVersion: 1,
    id: 'get205-reference-native-v6-source-hero-clutter-validation',
    ticket: 'GET-205',
    valid: errors.length === 0,
    errors,
    requiredCategories: [...required],
    declaredCount: manifest.phaseB.clutter.length,
    randomFillerAllowed: manifest.phaseB.randomFillerAllowed,
    checks,
  };
};

export const validateSourceHero = ({ manifestPath, outputRoot }) => {
  const manifest = readJson(manifestPath);
  const layout = readJson(resolve(repositoryRoot, manifest.authority.layoutManifest.path));
  const build = readJson(resolve(outputRoot, manifest.outputs.buildReport));
  const render = readJson(resolve(outputRoot, manifest.outputs.renderReport));
  const dependency = readJson(resolve(outputRoot, manifest.outputs.dependencyReport));
  const identity = render.identity ?? {};
  const legibility = render.legibility ?? {};
  const errors = [];

  const phaseAPath = resolve(repositoryRoot, manifest.source.acceptedPhaseAScene.path);
  if (sha256(phaseAPath) !== manifest.source.acceptedPhaseAScene.sha256) {
    errors.push('accepted Phase A scene hash drifted');
  }
  if (build.sourceGeometryUnchanged !== true ||
      JSON.stringify(build.sourceGeometryBefore) !== JSON.stringify(build.sourceGeometryAfter)) {
    errors.push('accepted source geometry or transforms changed during B/C');
  }
  if (build.cameraVisibleProceduralEnvelopeCount !== 0 || build.generatedFacadeCount !== 0) {
    errors.push('source hero contains prohibited envelope or generated facade geometry');
  }
  if (build.sourceSurfaceIdentity?.appliedParcelCount !==
      manifest.phaseC.sourceSurfaceIdentity.parcelToneOverrides.length) {
    errors.push('declared source surface identity variations were not applied');
  }
  if (build.windows?.geometryAuthority !== 'source-window-mesh-instances-bounded-relief' ||
      build.windows?.generatedWindowGridObjects !== 0 ||
      build.windows?.cyanResidentialWindowObjects !== 0) {
    errors.push('window authoring escaped the existing source Light meshes');
  }
  if (build.clutter?.allPurposeTagged !== true || build.clutter?.randomFillerObjects !== 0) {
    errors.push('Phase B clutter is missing purpose tags or contains random filler');
  }
  if (dependency.valid !== true || dependency.scene?.reopened !== true ||
      dependency.missingExternalImageCount !== 0 || dependency.outsideDurableRootCount !== 0) {
    errors.push('derived source hero failed the save-reopen image dependency gate');
  }
  if (render.engine !== 'CYCLES' || render.device !== 'METAL' || render.samples !== manifest.render.samples) {
    errors.push('final source hero must render in Cycles/Metal at the declared sample count');
  }
  if (render.camera?.frozen !== true || JSON.stringify(render.camera) !== JSON.stringify(manifest.camera)) {
    errors.push('source hero camera drifted');
  }
  for (const key of ['stateBakes', 'cutouts', 'mobileProfile', 'runtimeMutation', 'publication']) {
    if (render[key] !== false) errors.push(`${key} must remain false`);
  }

  const referenceMask = resolve(repositoryRoot, manifest.authority.approvedGreyboxBuildingMask.path);
  const candidateMask = resolve(outputRoot, manifest.outputs.sourceOnlyMask);
  if (sha256(referenceMask) !== manifest.authority.approvedGreyboxBuildingMask.sha256) {
    errors.push('approved greybox mask hash drifted');
  }
  const intersectionOverUnion = maskIoU(
    decodeGray(referenceMask, manifest.camera.width, manifest.camera.height),
    decodeGray(candidateMask, manifest.camera.width, manifest.camera.height)
  );
  const massingParity = {
    evidence: manifest.acceptance.massingParity.evidence,
    intersectionOverUnion,
    minimumIntersectionOverUnion: manifest.acceptance.massingParity.minimumIntersectionOverUnion,
    pass: intersectionOverUnion >= manifest.acceptance.massingParity.minimumIntersectionOverUnion,
  };
  if (!massingParity.pass) errors.push('source-only silhouette is below the approved IoU floor');

  const mission = manifest.acceptance.missionLegibility;
  const missionErrors = [];
  const recordMissionError = (message) => {
    missionErrors.push(message);
    errors.push(message);
  };
  if (identity.evidence !== mission.evidence ||
      identity.meaningfulVisibleCount < mission.minimumMeaningfulIdentities) {
    recordMissionError('fewer than ten meaningful source parcel identities remain visible');
  }
  if (identity.largestFrameFraction > mission.maximumIdentityFrameFraction) {
    recordMissionError('one source parcel exceeds the hero identity cap');
  }
  if (identity.surfaceEvidence !== manifest.acceptance.surfaceIdentity.evidence ||
      identity.surfaceDistinctIdentityCount < manifest.acceptance.surfaceIdentity.minimumDistinguishableIdentities ||
      identity.surfaceEligibleIdentityCount < manifest.acceptance.surfaceIdentity.minimumDistinguishableIdentities) {
    recordMissionError('fewer than twelve source parcels are distinguishable by rendered surface');
  }
  for (const [category, minimum] of Object.entries(mission.minimumPixels)) {
    if (!Number.isFinite(legibility[`${category}Pixels`]) || legibility[`${category}Pixels`] < minimum) {
      recordMissionError(`${category} legibility is below ${minimum} pixels`);
    }
  }
  if (legibility.foregroundRoofMaximumParcelFrameHeightFraction > mission.maximumForegroundRoofFrameHeightFraction) {
    recordMissionError('foreground roof span exceeds the approved cap');
  }

  const missionReport = {
    schemaVersion: 1,
    id: 'get205-reference-native-v6-source-hero-mission-legibility',
    ticket: 'GET-205',
    valid: missionErrors.length === 0,
    errors: missionErrors,
    thresholds: mission,
    massingParity,
    identity,
    legibility,
  };

  const clutter = validateClutterContract(manifest, layout);
  if (!clutter.valid) errors.push(...clutter.errors);
  return {
    schemaVersion: 1,
    id: 'get205-reference-native-v6-source-hero-validation',
    ticket: 'GET-205',
    valid: errors.length === 0,
    errors,
    dependency,
    massingParity,
    identity,
    legibility,
    mission: missionReport,
    clutter,
    build,
    futureStateObligation: manifest.futureStateObligation,
    downstreamBlocked: true,
  };
};

if (process.argv[1] && resolve(process.argv[1]) === resolve(import.meta.filename)) {
  const manifestPath = resolve(
    repositoryRoot,
    'art/blender/get205/manifests/reference-native-v6-source-hero.json'
  );
  const manifest = readJson(manifestPath);
  const outputRoot = resolve(repositoryRoot, manifest.outputs.root);
  for (const filename of [
    manifest.outputs.buildReport,
    manifest.outputs.renderReport,
    manifest.outputs.dependencyReport,
    manifest.outputs.sourceOnlyMask,
  ]) {
    if (!existsSync(resolve(outputRoot, filename))) {
      throw new Error(`GET-205 source hero evidence is missing: ${filename}`);
    }
  }
  const report = validateSourceHero({ manifestPath, outputRoot });
  writeFileSync(
    resolve(outputRoot, manifest.outputs.clutterReport),
    `${JSON.stringify(report.clutter, null, 2)}\n`,
    'utf8'
  );
  writeFileSync(
    resolve(outputRoot, manifest.outputs.missionReport),
    `${JSON.stringify(report.mission, null, 2)}\n`,
    'utf8'
  );
  writeFileSync(
    resolve(outputRoot, manifest.outputs.validationReport),
    `${JSON.stringify(report, null, 2)}\n`,
    'utf8'
  );
  process.stdout.write(`${JSON.stringify(report, null, 2)}\n`);
  if (!report.valid) process.exitCode = 1;
}
