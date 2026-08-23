import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const repositoryRoot = resolve(import.meta.dirname, '../..');
const defaultManifestPath = resolve(
  repositoryRoot,
  'art/blender/get205/manifests/reference-native-v6-source-hero-phase-a.json'
);

const sha256 = (path) =>
  createHash('sha256').update(readFileSync(path)).digest('hex');

const readJson = (path) => JSON.parse(readFileSync(path, 'utf8'));

const decodeGray = (path, width, height) => {
  if (!existsSync(path)) throw new Error(`GET-205 Phase A mask is missing: ${path}`);
  const result = spawnSync('ffmpeg', [
    '-v', 'error', '-i', path,
    '-vf', `scale=${width}:${height}:flags=neighbor`,
    '-frames:v', '1', '-f', 'rawvideo', '-pix_fmt', 'gray', 'pipe:1',
  ], {
    encoding: null,
    maxBuffer: width * height + 1024 * 1024,
  });
  if (result.status !== 0) {
    throw new Error(`ffmpeg failed for ${path}: ${result.stderr?.toString('utf8') ?? ''}`);
  }
  if (result.stdout.length !== width * height) {
    throw new Error(`GET-205 Phase A mask byte mismatch: ${path}`);
  }
  return result.stdout;
};

export const binaryMaskIntersectionOverUnion = (reference, candidate, threshold = 128) => {
  if (reference.length === 0 || reference.length !== candidate.length) {
    throw new Error('GET-205 Phase A masks must be non-empty and equally registered');
  }
  let intersection = 0;
  let union = 0;
  for (let index = 0; index < reference.length; index += 1) {
    const referenceOn = reference[index] >= threshold;
    const candidateOn = candidate[index] >= threshold;
    if (referenceOn && candidateOn) intersection += 1;
    if (referenceOn || candidateOn) union += 1;
  }
  if (union === 0) throw new Error('GET-205 Phase A masks have an empty union');
  return intersection / union;
};

const evaluateMassing = (manifest, outputRoot) => {
  const referenceDefinition = manifest.authority.approvedGreyboxBuildingMask;
  const referencePath = resolve(repositoryRoot, referenceDefinition.path);
  const candidatePath = resolve(outputRoot, manifest.outputs.sourceOnlyMask);
  if (sha256(referencePath) !== referenceDefinition.sha256) {
    throw new Error('approved v6 greybox building-mask hash drifted');
  }
  const intersectionOverUnion = binaryMaskIntersectionOverUnion(
    decodeGray(referencePath, manifest.camera.width, manifest.camera.height),
    decodeGray(candidatePath, manifest.camera.width, manifest.camera.height)
  );
  const minimum = manifest.acceptance.massingParity.minimumIntersectionOverUnion;
  return {
    schemaVersion: 1,
    id: 'get205-reference-native-v6-source-hero-phase-a-massing',
    ticket: 'GET-205',
    evidence: manifest.acceptance.massingParity.evidence,
    referenceMask: {
      path: referenceDefinition.path,
      sha256: referenceDefinition.sha256,
    },
    candidateMask: {
      path: candidatePath.replace(`${repositoryRoot}/`, ''),
      sha256: sha256(candidatePath),
    },
    intersectionOverUnion,
    minimumIntersectionOverUnion: minimum,
    pass: intersectionOverUnion >= minimum,
  };
};

export const validatePhaseA = ({ manifestPath = defaultManifestPath } = {}) => {
  const manifest = readJson(manifestPath);
  const outputRoot = resolve(repositoryRoot, manifest.outputs.root);
  const requiredFiles = {
    scene: manifest.outputs.scene,
    composition: manifest.outputs.rawComposition,
    sourceOnlyMask: manifest.outputs.sourceOnlyMask,
    glyphPreview: manifest.outputs.glyphPreview,
    dependencies: manifest.outputs.dependencyReport,
    provenance: manifest.outputs.provenanceReport,
    glyph: manifest.outputs.glyphReport,
    render: 'render-report.json',
  };
  for (const [identity, filename] of Object.entries(requiredFiles)) {
    const path = resolve(outputRoot, filename);
    if (!existsSync(path)) throw new Error(`GET-205 Phase A ${identity} is missing: ${path}`);
  }
  const dependencies = readJson(resolve(outputRoot, manifest.outputs.dependencyReport));
  const provenance = readJson(resolve(outputRoot, manifest.outputs.provenanceReport));
  const glyph = readJson(resolve(outputRoot, manifest.outputs.glyphReport));
  const render = readJson(resolve(outputRoot, 'render-report.json'));
  const massing = evaluateMassing(manifest, outputRoot);
  const errors = [];

  if (manifest.stage !== 'source-architecture-phase-a-gate') {
    errors.push('only the source-architecture Phase A gate is authorized');
  }
  if (manifest.source.geometryMode !== 'real-source-assemblies-no-camera-visible-envelopes') {
    errors.push('Phase A geometry mode is not real source architecture');
  }
  for (const [identity, declaration] of Object.entries(manifest.source.immutableInputs)) {
    const path = resolve(repositoryRoot, declaration.path);
    if (!existsSync(path) || sha256(path) !== declaration.sha256) {
      errors.push(`immutable input drifted: ${identity}`);
    }
  }
  if (
    dependencies.valid !== true ||
    dependencies.scene?.reopened !== true ||
    dependencies.missingExternalImageCount !== 0 ||
    dependencies.outsideDurableRootCount !== 0
  ) {
    errors.push('save-reopen dependency preflight is not clean');
  }
  if (provenance.parcelCount !== 27 || provenance.parcels?.length !== 27) {
    errors.push('provenance does not cover all 27 frozen parcels');
  }
  if (provenance.cameraVisibleProceduralEnvelopeCount !== 0) {
    errors.push('camera-visible procedural parcel envelopes remain');
  }
  if (provenance.generatedReplacementFacadeCount !== 0) {
    errors.push('generated replacement facades remain');
  }
  const declarations = new Map(manifest.parcelSources.map((entry) => [entry.id, entry]));
  const requiredFields = manifest.acceptance.provenance.requiredPerParcelFields;
  for (const parcel of provenance.parcels ?? []) {
    const declaration = declarations.get(parcel.id);
    if (!declaration) {
      errors.push(`unsupported provenance parcel: ${parcel.id}`);
      continue;
    }
    for (const field of requiredFields) {
      if (!(field in parcel)) errors.push(`${parcel.id} is missing provenance field ${field}`);
    }
    if (parcel.sourceCollection !== declaration.sourceCollection) {
      errors.push(`${parcel.id} source collection does not match the manifest`);
    }
    if (!parcel.retainedSourceObjects?.length || !parcel.retainedSourceMaterials?.length) {
      errors.push(`${parcel.id} has empty retained source identity`);
    }
    if (!(parcel.vertexCount > 0) || !(parcel.triangleCount > 0)) {
      errors.push(`${parcel.id} has no real mesh complexity`);
    }
    if (!/^[a-f0-9]{64}$/u.test(parcel.meshSha256 ?? '')) {
      errors.push(`${parcel.id} has no mesh fingerprint`);
    }
    if (parcel.cameraVisibleProceduralEnvelope !== false) {
      errors.push(`${parcel.id} reports a camera-visible procedural envelope`);
    }
    if (parcel.generatedReplacementFacade !== false) {
      errors.push(`${parcel.id} reports a generated replacement facade`);
    }
  }
  if (massing.evidence !== manifest.acceptance.massingParity.evidence || !massing.pass) {
    errors.push(
      `source-only silhouette IoU ${massing.intersectionOverUnion.toFixed(6)} is below ` +
      manifest.acceptance.massingParity.minimumIntersectionOverUnion
    );
  }
  for (const component of manifest.identity.hidzu.requiredComponents) {
    if (!(glyph.componentCounts?.[component] > 0)) {
      errors.push(`dimensional HIDZU component is missing: ${component}`);
    }
  }
  if (glyph.towerCopy !== manifest.identity.hidzu.glyphPreview.requiredCopy) {
    errors.push(`tower glyph copy is ${JSON.stringify(glyph.towerCopy)}, expected HIDZU`);
  }
  if (glyph.nonMirroredTransformProof !== true || glyph.frozenCamera !== true) {
    errors.push('HIDZU glyph preview lacks frozen-camera non-mirrored transform proof');
  }
  if (glyph.bannerPlaneCount !== 0 || glyph.decalCount !== 0) {
    errors.push('HIDZU identity contains a banner plane or decal');
  }
  for (const key of [
    'phaseBClutter',
    'phaseCPhotographicFinish',
    'blueHourHero',
    'stateBakes',
    'cutouts',
    'mobileProfile',
    'runtimeMutation',
    'publication',
    'commitAuthorized',
  ]) {
    if (render[key] !== false) errors.push(`${key} must remain false at the Phase A gate`);
  }
  return {
    schemaVersion: 1,
    id: 'get205-reference-native-v6-source-hero-phase-a-validation',
    ticket: 'GET-205',
    stage: manifest.stage,
    valid: errors.length === 0,
    errors,
    dependencies: {
      reopened: dependencies.scene.reopened,
      missingExternalImageCount: dependencies.missingExternalImageCount,
      outsideDurableRootCount: dependencies.outsideDurableRootCount,
      externalImageCount: dependencies.externalImageCount,
    },
    provenance: {
      parcelCount: provenance.parcelCount,
      cameraVisibleProceduralEnvelopeCount: provenance.cameraVisibleProceduralEnvelopeCount,
      generatedReplacementFacadeCount: provenance.generatedReplacementFacadeCount,
      sourcePack: provenance.sourcePack,
    },
    massing,
    glyph: {
      towerCopy: glyph.towerCopy,
      nonMirroredTransformProof: glyph.nonMirroredTransformProof,
      componentCounts: glyph.componentCounts,
      preview: manifest.outputs.glyphPreview,
    },
    downstreamBlocked: true,
  };
};

if (process.argv[1] && resolve(process.argv[1]) === resolve(import.meta.filename)) {
  const manifestIndex = process.argv.indexOf('--manifest');
  const manifestPath = manifestIndex >= 0
    ? resolve(process.argv[manifestIndex + 1])
    : defaultManifestPath;
  const report = validatePhaseA({ manifestPath });
  const manifest = readJson(manifestPath);
  const output = resolve(repositoryRoot, manifest.outputs.root, manifest.outputs.validationReport);
  const massingOutput = resolve(repositoryRoot, manifest.outputs.root, manifest.outputs.massingReport);
  writeFileSync(output, `${JSON.stringify(report, null, 2)}\n`, 'utf8');
  writeFileSync(massingOutput, `${JSON.stringify(report.massing, null, 2)}\n`, 'utf8');
  process.stdout.write(`${JSON.stringify(report, null, 2)}\n`);
  if (!report.valid) process.exitCode = 1;
}
