import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const repositoryRoot = resolve(import.meta.dirname, '../..');
const defaultManifestPath = resolve(
  repositoryRoot,
  'art/blender/get205/manifests/reference-native-v6-dense-r1-source-hero.json'
);

const sha256 = (path) => createHash('sha256').update(readFileSync(path)).digest('hex');
const readJson = (path) => JSON.parse(readFileSync(path, 'utf8'));

const decodeRgb = (path, width, height) => {
  const result = spawnSync('ffmpeg', [
    '-v', 'error', '-i', path,
    '-vf', `scale=${width}:${height}:flags=neighbor`,
    '-frames:v', '1', '-f', 'rawvideo', '-pix_fmt', 'rgb24', 'pipe:1',
  ], { encoding: null, maxBuffer: width * height * 3 + 1024 * 1024 });
  if (result.status !== 0) {
    throw new Error(`ffmpeg failed for ${path}: ${result.stderr?.toString('utf8') ?? ''}`);
  }
  if (result.stdout.length !== width * height * 3) {
    throw new Error(`decoded mask byte mismatch for ${path}`);
  }
  return result.stdout;
};

const silhouetteIoU = (referencePath, candidatePath, width, height) => {
  const reference = decodeRgb(referencePath, width, height);
  const candidate = decodeRgb(candidatePath, width, height);
  let intersection = 0;
  let union = 0;
  for (let index = 0; index < width * height; index += 1) {
    const offset = index * 3;
    const referenceOn = Math.max(reference[offset], reference[offset + 1], reference[offset + 2]) > 12;
    const candidateOn = Math.max(candidate[offset], candidate[offset + 1], candidate[offset + 2]) > 12;
    if (referenceOn && candidateOn) intersection += 1;
    if (referenceOn || candidateOn) union += 1;
  }
  if (union === 0) throw new Error('source silhouette masks have an empty union');
  return intersection / union;
};

const directionalCoverage = (pixels, width, height) => {
  const counts = { upperLeft: 0, upperRight: 0, lowerLeft: 0, lowerRight: 0 };
  const middleX = Math.floor(width / 2);
  const middleY = Math.floor(height / 2);
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const offset = (y * width + x) * 3;
      if (Math.max(pixels[offset], pixels[offset + 1], pixels[offset + 2]) <= 12) continue;
      const key = y < middleY
        ? (x < middleX ? 'upperLeft' : 'upperRight')
        : (x < middleX ? 'lowerLeft' : 'lowerRight');
      counts[key] += 1;
    }
  }
  const quadrantPixels = middleX * middleY;
  return Object.fromEntries(
    Object.entries(counts).map(([key, count]) => [key, count / quadrantPixels])
  );
};

const directionalRatios = (referencePath, candidatePath, width, height) => {
  const reference = directionalCoverage(decodeRgb(referencePath, width, height), width, height);
  const candidate = directionalCoverage(decodeRgb(candidatePath, width, height), width, height);
  return {
    reference,
    candidate,
    ratios: Object.fromEntries(
      Object.keys(reference).map((key) => [key, candidate[key] / reference[key]])
    ),
  };
};

export const validateDenseR1SourceHero = ({ manifestPath = defaultManifestPath } = {}) => {
  const manifest = readJson(manifestPath);
  const outputRoot = resolve(repositoryRoot, manifest.outputs.root);
  const paths = {
    scene: resolve(outputRoot, manifest.outputs.scene),
    rawHero: resolve(outputRoot, manifest.outputs.rawHero),
    sourceIdentityMask: resolve(outputRoot, manifest.outputs.sourceIdentityMask),
    hidzuGlyphPreview: resolve(outputRoot, manifest.outputs.hidzuGlyphPreview),
    dependencies: resolve(outputRoot, manifest.outputs.dependencyReport),
    provenance: resolve(outputRoot, manifest.outputs.provenanceReport),
    render: resolve(outputRoot, manifest.outputs.renderReport),
  };
  const errors = [];
  for (const [identity, path] of Object.entries(paths)) {
    if (!existsSync(path)) errors.push(`missing ${identity}: ${path}`);
  }
  if (errors.length) {
    return { schemaVersion: 1, id: manifest.id, ticket: 'GET-205', valid: false, errors };
  }

  const dependencies = readJson(paths.dependencies);
  const provenance = readJson(paths.provenance);
  const render = readJson(paths.render);
  const width = manifest.camera.width;
  const height = manifest.camera.height;
  const referenceMask = resolve(repositoryRoot, manifest.authority.denseIdentityMask.path);
  if (!existsSync(referenceMask) || sha256(referenceMask) !== manifest.authority.denseIdentityMask.sha256) {
    errors.push('accepted dense-r1 identity mask drifted');
  }
  const iou = errors.length ? 0 : silhouetteIoU(referenceMask, paths.sourceIdentityMask, width, height);
  if (iou < manifest.acceptance.minimumSilhouetteIoU) {
    errors.push(
      `source silhouette IoU ${iou.toFixed(6)} is below ${manifest.acceptance.minimumSilhouetteIoU}`
    );
  }
  const referenceBuildingMask = resolve(
    repositoryRoot,
    manifest.authority.referenceBuildingMask?.path ?? ''
  );
  if (
    !existsSync(referenceBuildingMask) ||
    sha256(referenceBuildingMask) !== manifest.authority.referenceBuildingMask?.sha256
  ) {
    errors.push('Reference 2 building mask drifted');
  }
  const directional = errors.includes('Reference 2 building mask drifted')
    ? { reference: {}, candidate: {}, ratios: {} }
    : directionalRatios(referenceBuildingMask, paths.sourceIdentityMask, width, height);
  const directionalBand = manifest.acceptance.directionalBuildingRatio;
  if (directionalBand) {
    for (const [region, ratio] of Object.entries(directional.ratios)) {
      if (ratio < directionalBand.minimum || ratio > directionalBand.maximum) {
        errors.push(
          `${region} source building ratio ${ratio.toFixed(6)} is outside ` +
          `${directionalBand.minimum}-${directionalBand.maximum}`
        );
      }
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
  if (provenance.retainedParcelCount !== manifest.acceptance.requiredRetainedParcels) {
    errors.push(
      `retainedParcelCount is not ${manifest.acceptance.requiredRetainedParcels}`
    );
  }
  if (provenance.addedParcelCount !== manifest.acceptance.requiredAddedParcels) {
    errors.push(`addedParcelCount is not ${manifest.acceptance.requiredAddedParcels}`);
  }
  if (
    provenance.insetSourceSupportCount !==
    manifest.architecture.insetSourceSupport.requiredInstances
  ) {
    errors.push(
      `insetSourceSupportCount is not ` +
      `${manifest.architecture.insetSourceSupport.requiredInstances}`
    );
  }
  if (provenance.playableParcelCount !== manifest.acceptance.requiredPlayableParcels) {
    errors.push(`playableParcelCount is not ${manifest.acceptance.requiredPlayableParcels}`);
  }
  if (provenance.perimeterBuildingCount !== manifest.acceptance.requiredPerimeterBuildings) {
    errors.push(
      `perimeterBuildingCount is not ${manifest.acceptance.requiredPerimeterBuildings}`
    );
  }
  if (provenance.catalogTemplateCount !== 30 || new Set(provenance.catalogPrefixes).size !== 30) {
    errors.push('the source refit does not use the complete 30-building catalog');
  }
  const perimeterIdentities = provenance.perimeter?.map(({ assemblyIdentity }) => assemblyIdentity) ?? [];
  if (new Set(perimeterIdentities).size !== provenance.perimeterBuildingCount) {
    errors.push('perimeter source assembly identity repeats');
  }
  const addedPrefixes = provenance.addedParcels?.map(({ sourcePrefix }) => sourcePrefix) ?? [];
  if (new Set(addedPrefixes).size !== manifest.acceptance.requiredAddedParcels) {
    errors.push('an added playable parcel repeats its catalog donor');
  }
  if (
    render.hidzuGlyph?.towerCopy !== manifest.identity.hidzu.copy ||
    render.hidzuGlyph?.font !== manifest.identity.hidzu.font ||
    render.hidzuGlyph?.bannerPlaneCount !== 0 ||
    render.hidzuGlyph?.decalCount !== 0
  ) {
    errors.push('dimensional DIN HIDZU identity gate failed');
  }
  for (const [category, minimum] of Object.entries(manifest.acceptance.minimumMissionMasks)) {
    const key = `${category}Pixels`;
    if ((render.missionMasks?.[key] ?? 0) < minimum) {
      errors.push(`${key} ${(render.missionMasks?.[key] ?? 0)} is below ${minimum}`);
    }
  }
  if (
    render.stateBakesAllowed !== false ||
    render.runtimeMutationAllowed !== false ||
    render.publicationAllowed !== false ||
    manifest.gates.stateBakesAllowed !== false ||
    manifest.gates.runtimeMutationAllowed !== false ||
    manifest.gates.publicationAllowed !== false
  ) {
    errors.push('downstream work was not parked at the source-hero gate');
  }
  return {
    schemaVersion: 1,
    id: `${manifest.id}-validation`,
    ticket: 'GET-205',
    stage: manifest.stage,
    valid: errors.length === 0,
    errors,
    dependencyPreflight: {
      reopened: dependencies.scene.reopened,
      missingExternalImageCount: dependencies.missingExternalImageCount,
      outsideDurableRootCount: dependencies.outsideDurableRootCount,
    },
    provenance: {
      retainedParcelCount: provenance.retainedParcelCount,
      addedParcelCount: provenance.addedParcelCount,
      insetSourceSupportCount: provenance.insetSourceSupportCount,
      playableParcelCount: provenance.playableParcelCount,
      perimeterBuildingCount: provenance.perimeterBuildingCount,
      catalogTemplateCount: provenance.catalogTemplateCount,
    },
    silhouette: {
      reference: manifest.authority.denseIdentityMask,
      candidate: {
        path: paths.sourceIdentityMask.replace(`${repositoryRoot}/`, ''),
        sha256: sha256(paths.sourceIdentityMask),
      },
      intersectionOverUnion: iou,
      minimumIntersectionOverUnion: manifest.acceptance.minimumSilhouetteIoU,
    },
    directionalBuildingDensity: directional,
    missionMasks: render.missionMasks,
    hidzuGlyph: render.hidzuGlyph,
    downstreamParked: true,
  };
};

if (process.argv[1] && resolve(process.argv[1]) === resolve(import.meta.filename)) {
  const manifestIndex = process.argv.indexOf('--manifest');
  const manifestPath = manifestIndex >= 0 ? resolve(process.argv[manifestIndex + 1]) : defaultManifestPath;
  const manifest = readJson(manifestPath);
  const report = validateDenseR1SourceHero({ manifestPath });
  const output = resolve(repositoryRoot, manifest.outputs.root, manifest.outputs.validationReport);
  writeFileSync(output, `${JSON.stringify(report, null, 2)}\n`, 'utf8');
  process.stdout.write(`${JSON.stringify(report, null, 2)}\n`);
  if (!report.valid) process.exitCode = 1;
}
