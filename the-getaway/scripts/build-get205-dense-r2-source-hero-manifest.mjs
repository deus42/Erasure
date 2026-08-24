import { createHash } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const repositoryRoot = resolve(import.meta.dirname, '../..');
const sourcePath = resolve(
  repositoryRoot,
  'art/blender/get205/manifests/reference-native-v6-dense-r1-source-hero.json'
);
const densePath = resolve(
  repositoryRoot,
  'art/blender/get205/manifests/reference-native-v6-dense-r2.json'
);
const outputPath = resolve(
  repositoryRoot,
  'art/blender/get205/manifests/reference-native-v6-dense-r2-source-hero.json'
);
const sourceDeltaPath = resolve(
  repositoryRoot,
  'art/blender/get205/manifests/reference-delta-dense-r1-hero.json'
);
const outputDeltaPath = resolve(
  repositoryRoot,
  'art/blender/get205/manifests/reference-delta-dense-r2-hero.json'
);

const readJson = (path) => JSON.parse(readFileSync(path, 'utf8'));
const sha256 = (path) => createHash('sha256').update(readFileSync(path)).digest('hex');
const clone = (value) => structuredClone(value);
const relative = (path) => path.replace(`${repositoryRoot}/`, '');

const denseValidationPath = resolve(
  repositoryRoot,
  'art/references/get205/.generated/reference-native-v6-dense-r2-greybox/greybox-validation.json'
);
const denseScenePath = resolve(
  repositoryRoot,
  'art/references/get205/.generated/reference-native-v6-dense-r2-greybox/get205-reference-native-v6-dense-r2-greybox.blend'
);
const sourceGateMaskPath = resolve(
  repositoryRoot,
  'art/references/get205/.generated/reference-native-v6-dense-r2-source-hero/dense-r2-source-gate-greybox-mask-1440x900.png'
);
const referenceBuildingMaskPath = resolve(
  repositoryRoot,
  'art/references/get205/masks/kitbash-reference2-building-mask-v1.png'
);

const addedAssignments = [
  ['dense.r2.frame.southwest-01', 'SmallA', 'north', 0, 'NT2-SmallA-r2-southwest-01'],
  ['dense.r2.frame.southwest-02', 'SmallB', 'north', 0, 'NT2-SmallB-r2-southwest-02'],
  ['dense.r2.frame.south-03', 'SmallD', 'north', 0, 'NT2-SmallD-r2-south-03'],
  ['dense.r2.frame.east-north-01', 'SmallE', 'west', 90, 'NT2-SmallE-r2-east-north-01'],
  ['dense.r2.frame.east-north-02', 'SmallF', 'west', 90, 'NT2-SmallF-r2-east-north-02'],
  ['dense.r2.frame.east-mid-03', 'SmallG', 'west', 90, 'NT2-SmallG-r2-east-mid-03'],
  ['dense.r2.frame.east-south-01', 'SmallH', 'west', 90, 'NT2-SmallH-r2-east-south-01'],
  ['dense.r2.frame.east-south-02', 'LargeA', 'west', 90, 'NT2-LargeA-r2-east-south-02'],
  ['dense.r2.frame.north-hidzu-04', 'LargeH', 'south', 0, 'NT2-LargeH-r2-north-hidzu-04'],
  ['dense.r2.frame.south-04', 'LargeI', 'north', 0, 'NT2-LargeI-r2-south-04'],
  ['dense.r2.frame.south-05', 'LargeJ', 'north', 0, 'NT2-LargeJ-r2-south-05'],
].map(([id, sourcePrefix, streetFace, rotationDegrees, assemblyIdentity]) => ({
  id,
  sourcePrefix,
  streetFace,
  rotationDegrees,
  assemblyIdentity,
  operation: 'catalog-source-collection-instance',
}));

export const buildDenseR2SourceHeroManifest = () => {
  const base = readJson(sourcePath);
  const dense = readJson(densePath);
  const manifest = clone(base);
  manifest.schemaVersion = 2;
  manifest.id = 'get205-reference-native-v6-dense-r2-source-hero';
  manifest.stage = 'blue-hour-source-refit-dense-r2';
  manifest.authority.denseGreyboxAccepted = true;
  manifest.authority.acceptanceBasis = 'internally-green-reference-directional-density-and-mission-gate';
  manifest.authority.denseManifest = {
    path: relative(densePath),
    sha256: sha256(densePath),
  };
  manifest.authority.denseValidation = {
    path: relative(denseValidationPath),
    sha256: sha256(denseValidationPath),
  };
  manifest.authority.denseScene = {
    path: relative(denseScenePath),
    sha256: sha256(denseScenePath),
  };
  manifest.authority.denseIdentityMask = {
    path: relative(sourceGateMaskPath),
    sha256: existsSync(sourceGateMaskPath) ? sha256(sourceGateMaskPath) : null,
  };
  manifest.authority.referenceBuildingMask = {
    path: relative(referenceBuildingMaskPath),
    sha256: sha256(referenceBuildingMaskPath),
  };
  manifest.camera.targetLayout = {
    x: 16.491851806641,
    y: 15.812255859375,
    z: 1.62196858724,
  };
  manifest.camera.role = 'offline-reference-density-overview';
  manifest.camera.basis = 'dense-r2-reference-balanced-lower-frame-target';
  manifest.camera.targetSumDeltaFromAcceptedR8 = -6;
  manifest.architecture.addedParcels = [
    ...clone(base.architecture.addedParcels),
    ...addedAssignments,
  ];
  manifest.architecture.insetSourceSupport.requiredInstances = dense.parcels.length;
  const retainedForeground = new Set([
    'perimeter.foreground.mid-01',
    'perimeter.foreground.mid-02',
    'perimeter.foreground.mid-03',
    'perimeter.foreground.mid-04',
    'perimeter.foreground.south-03',
  ]);
  manifest.perimeter.foregroundFrame = base.perimeter.foregroundFrame.filter(({ id }) =>
    retainedForeground.has(id)
  );
  manifest.perimeter.expectedBuildings = 463;
  manifest.acceptance.requiredAddedParcels = manifest.architecture.addedParcels.length;
  manifest.acceptance.requiredPlayableParcels = dense.parcels.length;
  manifest.acceptance.requiredPerimeterBuildings = manifest.perimeter.expectedBuildings;
  manifest.acceptance.directionalBuildingRatio = {
    minimum: 0.75,
    maximum: 1.25,
  };
  manifest.outputs = {
    root: 'art/references/get205/.generated/reference-native-v6-dense-r2-source-hero',
    scene: 'get205-reference-native-v6-dense-r2-source-hero.blend',
    rawHero: 'dense-r2-blue-hour-source-hero-1440x900.png',
    referenceComparison: 'dense-r2-reference2-vs-blue-hour-source-hero-2880x900.png',
    sourceGateGreyboxMask: 'dense-r2-source-gate-greybox-mask-1440x900.png',
    sourceIdentityMask: 'dense-r2-source-identity-mask-1440x900.png',
    missionMaskPrefix: 'dense-r2-mission',
    hidzuGlyphPreview: 'dense-r2-hidzu-glyph-preview.png',
    roadCrop: 'dense-r2-road-crop-200.png',
    facadeCrop: 'dense-r2-facade-crop-200.png',
    dependencyReport: 'dependency-report.json',
    provenanceReport: 'provenance-report.json',
    renderReport: 'render-report.json',
    lookValidationReport: 'art016-validation.json',
    validationReport: 'validation-report.json',
  };
  return manifest;
};

export const writeDenseR2SourceHeroManifest = () => {
  const manifest = buildDenseR2SourceHeroManifest();
  writeFileSync(outputPath, `${JSON.stringify(manifest, null, 2)}\n`);
  const delta = clone(readJson(sourceDeltaPath));
  const viewportAspect = manifest.camera.width / manifest.camera.height;
  const elevationRadians = manifest.camera.elevationDegrees * Math.PI / 180;
  const targetScreenShiftY = -manifest.camera.targetSumDeltaFromAcceptedR8 *
    Math.sin(elevationRadians) / Math.sqrt(2) *
    manifest.architecture.unitMeters * viewportAspect /
    manifest.camera.verticalSpanMeters;
  delta.id = 'get205-reference-delta-dense-r2-hero';
  delta.candidate = `${manifest.outputs.root}/${manifest.outputs.rawHero}`;
  delta.camera = {
    targetLayout: clone(manifest.camera.targetLayout),
    verticalSpanMeters: manifest.camera.verticalSpanMeters,
    targetScreenShiftY,
    maskDerivation:
      'dense-r1-accepted-polygons-translated-by-exact-blender-orthographic-target-delta',
  };
  for (const [maskId, mask] of Object.entries(delta.masks)) {
    if (!Array.isArray(mask.candidate)) continue;
    if (!new Set(['road', 'facade', 'unlitFacade', 'ground']).has(maskId)) continue;
    mask.candidate = mask.candidate.map((region) => ({
      ...region,
      points: region.points.map(([x, y]) => [
        x,
        Math.max(0, Math.min(1, y + targetScreenShiftY)),
      ]),
    }));
    if (typeof mask.authority === 'string') {
      mask.authority = mask.authority.replaceAll('dense-r1', 'dense-r2');
    }
  }
  writeFileSync(outputDeltaPath, `${JSON.stringify(delta, null, 2)}\n`);
  return { outputPath, manifest, outputDeltaPath, delta };
};

if (process.argv[1] === import.meta.filename) {
  const { manifest, delta } = writeDenseR2SourceHeroManifest();
  process.stdout.write(`${JSON.stringify({
    id: manifest.id,
    retained: manifest.architecture.retainedParcels.length,
    added: manifest.architecture.addedParcels.length,
    perimeter: manifest.perimeter.expectedBuildings,
    maskPinned: Boolean(manifest.authority.denseIdentityMask.sha256),
    delta: delta.id,
  }, null, 2)}\n`);
}
