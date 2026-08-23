import { createHash } from 'node:crypto';
import {
  existsSync,
  mkdirSync,
  readFileSync,
  writeFileSync,
} from 'node:fs';
import { dirname, resolve } from 'node:path';
import { spawnSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';

const repositoryRoot = resolve(import.meta.dirname, '../..');
const defaultContractPath = resolve(
  repositoryRoot,
  'art/blender/get205/manifests/reference-delta-v1.json'
);

const clamp = (value, minimum, maximum) =>
  Math.max(minimum, Math.min(maximum, value));

const srgbChannelToLinear = (channel) => {
  const value = channel / 255;
  return value <= 0.04045
    ? value / 12.92
    : ((value + 0.055) / 1.055) ** 2.4;
};

export const relativeLuminance = ([red, green, blue]) =>
  0.2126 * srgbChannelToLinear(red) +
  0.7152 * srgbChannelToLinear(green) +
  0.0722 * srgbChannelToLinear(blue);

export const rgbToLab = ([red, green, blue]) => {
  const r = srgbChannelToLinear(red);
  const g = srgbChannelToLinear(green);
  const b = srgbChannelToLinear(blue);
  const x = (0.4124564 * r + 0.3575761 * g + 0.1804375 * b) / 0.95047;
  const y = 0.2126729 * r + 0.7151522 * g + 0.072175 * b;
  const z = (0.0193339 * r + 0.119192 * g + 0.9503041 * b) / 1.08883;
  const transform = (value) =>
    value > 216 / 24389
      ? Math.cbrt(value)
      : (24389 / 27) * value / 116 + 16 / 116;
  const fx = transform(x);
  const fy = transform(y);
  const fz = transform(z);
  return {
    l: 116 * fy - 16,
    a: 500 * (fx - fy),
    b: 200 * (fy - fz),
  };
};

export const rgbToHsv = ([red, green, blue]) => {
  const r = red / 255;
  const g = green / 255;
  const b = blue / 255;
  const maximum = Math.max(r, g, b);
  const minimum = Math.min(r, g, b);
  const delta = maximum - minimum;
  let hue = 0;
  if (delta > 0) {
    if (maximum === r) hue = 60 * (((g - b) / delta) % 6);
    else if (maximum === g) hue = 60 * ((b - r) / delta + 2);
    else hue = 60 * ((r - g) / delta + 4);
  }
  if (hue < 0) hue += 360;
  return {
    hue,
    saturation: maximum === 0 ? 0 : delta / maximum,
    value: maximum,
  };
};

const classifyHue = (rgb, classifier) => {
  const hsv = rgbToHsv(rgb);
  return (
    hsv.hue >= classifier.hueMinimum &&
    hsv.hue <= classifier.hueMaximum &&
    hsv.saturation >= classifier.saturationMinimum &&
    hsv.value >= classifier.valueMinimum
  );
};

export const classifyAmber = (rgb, classifier) => classifyHue(rgb, classifier);
export const classifyCyan = (rgb, classifier) => classifyHue(rgb, classifier);

export const percentile = (values, quantile) => {
  if (values.length === 0) throw new Error('Cannot compute an empty percentile');
  const sorted = [...values].sort((left, right) => left - right);
  const position = clamp(quantile, 0, 1) * (sorted.length - 1);
  const lower = Math.floor(position);
  const upper = Math.ceil(position);
  if (lower === upper) return sorted[lower];
  const weight = position - lower;
  return sorted[lower] * (1 - weight) + sorted[upper] * weight;
};

const parseArgs = (argv) => {
  const parsed = { contract: defaultContractPath };
  for (let index = 0; index < argv.length; index += 1) {
    const token = argv[index];
    if (token === '--mode') parsed.mode = argv[++index];
    else if (token === '--contract') parsed.contract = resolve(argv[++index]);
    else if (token === '--candidate') parsed.candidate = resolve(argv[++index]);
    else if (token === '--identity-report') parsed.identityReport = resolve(argv[++index]);
    else if (token === '--output') parsed.output = resolve(argv[++index]);
    else throw new Error(`Unknown argument: ${token}`);
  }
  return parsed;
};

const sha256 = (path) =>
  createHash('sha256').update(readFileSync(path)).digest('hex');

const decodeRgb = (path, width, height) => {
  if (!existsSync(path)) throw new Error(`Image is missing: ${path}`);
  const result = spawnSync('ffmpeg', [
    '-v',
    'error',
    '-i',
    path,
    '-vf',
    `scale=${width}:${height}:flags=lanczos`,
    '-frames:v',
    '1',
    '-f',
    'rawvideo',
    '-pix_fmt',
    'rgb24',
    'pipe:1',
  ], {
    encoding: null,
    maxBuffer: width * height * 3 + 1024 * 1024,
  });
  if (result.status !== 0) {
    throw new Error(
      `ffmpeg failed for ${path}: ${result.stderr?.toString('utf8') ?? ''}`
    );
  }
  const expectedBytes = width * height * 3;
  if (result.stdout.length !== expectedBytes) {
    throw new Error(
      `Decoded byte mismatch for ${path}: expected ${expectedBytes}, got ${result.stdout.length}`
    );
  }
  return result.stdout;
};

const decodeGray = (path, width, height) => {
  if (!existsSync(path)) throw new Error(`Image is missing: ${path}`);
  const result = spawnSync('ffmpeg', [
    '-v',
    'error',
    '-i',
    path,
    '-vf',
    `scale=${width}:${height}:flags=neighbor`,
    '-frames:v',
    '1',
    '-f',
    'rawvideo',
    '-pix_fmt',
    'gray',
    'pipe:1',
  ], {
    encoding: null,
    maxBuffer: width * height + 1024 * 1024,
  });
  if (result.status !== 0) {
    throw new Error(
      `ffmpeg failed for ${path}: ${result.stderr?.toString('utf8') ?? ''}`
    );
  }
  const expectedBytes = width * height;
  if (result.stdout.length !== expectedBytes) {
    throw new Error(
      `Decoded byte mismatch for ${path}: expected ${expectedBytes}, got ${result.stdout.length}`
    );
  }
  return result.stdout;
};

export const binaryMaskFraction = (data, threshold) => {
  if (data.length === 0) throw new Error('Cannot analyze an empty binary mask');
  let buildingPixels = 0;
  for (const value of data) {
    if (value >= threshold) buildingPixels += 1;
  }
  return buildingPixels / data.length;
};

export const validateIdentityVisibility = (report, thresholds) => {
  const contributions = Array.isArray(report?.contributions)
    ? report.contributions.filter(
        ({ id, visibleFraction }) =>
          typeof id === 'string' && Number.isFinite(visibleFraction)
      )
    : [];
  const meaningful = contributions.filter(
    ({ visibleFraction }) =>
      visibleFraction >= thresholds.identityVisibleFractionMinimum
  );
  const largest = contributions.reduce(
    (current, contribution) =>
      current === null || contribution.visibleFraction > current.visibleFraction
        ? contribution
        : current,
    null
  );
  return {
    pass:
      meaningful.length >= thresholds.meaningfulIdentityMinimumCount &&
      largest !== null &&
      largest.visibleFraction <= thresholds.identityVisibleFractionMaximum,
    meaningfulCount: meaningful.length,
    requiredCount: thresholds.meaningfulIdentityMinimumCount,
    minimumVisibleFraction: thresholds.identityVisibleFractionMinimum,
    maximumVisibleFraction: thresholds.identityVisibleFractionMaximum,
    largest: largest
      ? { id: largest.id, visibleFraction: round(largest.visibleFraction) }
      : null,
  };
};

const pointInPolygon = (x, y, points) => {
  let inside = false;
  for (let index = 0, previous = points.length - 1; index < points.length; previous = index++) {
    const [x1, y1] = points[index];
    const [x2, y2] = points[previous];
    const crosses = y1 > y !== y2 > y;
    if (crosses) {
      const intersection = ((x2 - x1) * (y - y1)) / (y2 - y1) + x1;
      if (x < intersection) inside = !inside;
    }
  }
  return inside;
};

const maskIndices = (regions, width, height) => {
  const indices = [];
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const normalizedX = (x + 0.5) / width;
      const normalizedY = (y + 0.5) / height;
      if (
        regions.some(
          (region) =>
            region.type === 'polygon' &&
            pointInPolygon(normalizedX, normalizedY, region.points)
        )
      ) {
        indices.push(y * width + x);
      }
    }
  }
  if (indices.length === 0) throw new Error('A reference-delta mask is empty');
  return indices;
};

export const erodeMaskIndices = (indices, width, height, radius) => {
  if (!Number.isInteger(radius) || radius < 0) {
    throw new Error('Mask erosion radius must be a non-negative integer');
  }
  if (radius === 0) return [...indices];
  const source = new Set(indices);
  return indices.filter((index) => {
    const x = index % width;
    const y = Math.floor(index / width);
    for (let offsetY = -radius; offsetY <= radius; offsetY += 1) {
      for (let offsetX = -radius; offsetX <= radius; offsetX += 1) {
        const candidateX = x + offsetX;
        const candidateY = y + offsetY;
        if (
          candidateX < 0 || candidateX >= width ||
          candidateY < 0 || candidateY >= height ||
          !source.has(candidateY * width + candidateX)
        ) {
          return false;
        }
      }
    }
    return true;
  });
};

const pixel = (data, index) => {
  const offset = index * 3;
  return [data[offset], data[offset + 1], data[offset + 2]];
};

const buildLuminance = (data, width, height) => {
  const values = new Float64Array(width * height);
  for (let index = 0; index < values.length; index += 1) {
    values[index] = relativeLuminance(pixel(data, index));
  }
  return values;
};

const buildIntegral = (values, width, height) => {
  const stride = width + 1;
  const integral = new Float64Array((width + 1) * (height + 1));
  for (let y = 1; y <= height; y += 1) {
    let row = 0;
    for (let x = 1; x <= width; x += 1) {
      row += values[(y - 1) * width + (x - 1)];
      integral[y * stride + x] = integral[(y - 1) * stride + x] + row;
    }
  }
  return integral;
};

const neighborhoodMean = (integral, width, height, x, y, radius) => {
  const stride = width + 1;
  const left = Math.max(0, x - radius);
  const right = Math.min(width - 1, x + radius);
  const top = Math.max(0, y - radius);
  const bottom = Math.min(height - 1, y + radius);
  const sum =
    integral[(bottom + 1) * stride + right + 1] -
    integral[top * stride + right + 1] -
    integral[(bottom + 1) * stride + left] +
    integral[top * stride + left];
  return sum / ((right - left + 1) * (bottom - top + 1));
};

const colorFraction = (data, indices, classifier, predicate) => {
  let matches = 0;
  for (const index of indices) {
    if (predicate(pixel(data, index), classifier)) matches += 1;
  }
  return matches / indices.length;
};

const luminanceFraction = (luminance, indices, predicate) => {
  let matches = 0;
  for (const index of indices) {
    if (predicate(luminance[index])) matches += 1;
  }
  return matches / indices.length;
};

const shadowMeanLabB = (data, indices, luminance, maximumLuminance) => {
  let sum = 0;
  let count = 0;
  for (const index of indices) {
    if (luminance[index] <= maximumLuminance) {
      sum += rgbToLab(pixel(data, index)).b;
      count += 1;
    }
  }
  if (count === 0) throw new Error('Shadow mask contains no shadow-valued pixels');
  return { value: sum / count, pixels: count };
};

const roadSpecularCoverage = (
  data,
  indices,
  luminance,
  integral,
  width,
  height,
  analysis
) => {
  let matches = 0;
  for (const index of indices) {
    const x = index % width;
    const y = Math.floor(index / width);
    const value = luminance[index];
    if (value < analysis.specularRelativeLuminanceMinimum) continue;
    const localMean = neighborhoodMean(
      integral,
      width,
      height,
      x,
      y,
      analysis.localContrastRadius
    );
    const hsv = rgbToHsv(pixel(data, index));
    const localContrast = value - localMean;
    const coloredResponse =
      hsv.saturation >= 0.18 &&
      hsv.value >= 0.18 &&
      localContrast >= (analysis.specularColoredLocalContrastMinimum ?? 0);
    if (
      localContrast >= analysis.specularLocalContrastMinimum ||
      coloredResponse
    ) {
      matches += 1;
    }
  }
  return matches / indices.length;
};

export const measureRoadSpecularCoverage = (
  data,
  width,
  height,
  indices,
  analysis
) => {
  const luminance = buildLuminance(data, width, height);
  return roadSpecularCoverage(
    data,
    indices,
    luminance,
    buildIntegral(luminance, width, height),
    width,
    height,
    analysis
  );
};

const round = (value, digits = 8) => Number(value.toFixed(digits));
const ratio = (candidate, reference) => candidate / Math.max(reference, 1e-9);

export const measureUnlitFacadeReadability = (
  luminance,
  unlitFacadeIndices,
  groundIndices,
  analysis
) => {
  const unlitValues = unlitFacadeIndices
    .map((index) => luminance[index])
    .filter((value) => value <= analysis.unlitFacadeRelativeLuminanceMaximum);
  const groundValues = groundIndices.map((index) => luminance[index]);
  const mean = (values) =>
    values.reduce((sum, value) => sum + value, 0) / Math.max(values.length, 1);
  const unlitFacadeMeanLuminance = mean(unlitValues);
  const groundMeanLuminance = mean(groundValues);
  return {
    unlitFacadeMeanLuminance: round(unlitFacadeMeanLuminance),
    groundMeanLuminance: round(groundMeanLuminance),
    unlitFacadeToGroundRatio: round(
      ratio(unlitFacadeMeanLuminance, groundMeanLuminance)
    ),
    unlitFacadePixels: unlitValues.length,
    groundPixels: groundValues.length,
  };
};

const analyzeImage = (data, role, contract) => {
  const { width, height } = contract.analysis;
  const luminance = buildLuminance(data, width, height);
  const integral = buildIntegral(luminance, width, height);
  const masks = Object.fromEntries(
    Object.entries(contract.masks).map(([name, definition]) => [
      name,
      maskIndices(definition[role], width, height),
    ])
  );
  if (masks.road && contract.analysis.roadMaskErosionPixels > 0) {
    masks.road = erodeMaskIndices(
      masks.road,
      width,
      height,
      contract.analysis.roadMaskErosionPixels
    );
    if (masks.road.length === 0) {
      throw new Error('Road mask erosion removed every analysis pixel');
    }
  }
  const shadow = shadowMeanLabB(
    data,
    masks.shadow,
    luminance,
    contract.analysis.shadowRelativeLuminanceMaximum
  );
  const luminanceValues = Array.from(luminance);
  const metrics = {
    shadowMeanLabB: round(shadow.value),
    shadowPixels: shadow.pixels,
    amberFraction: round(
      colorFraction(
        data,
        masks.amber,
        contract.classifiers.amber,
        classifyAmber
      )
    ),
    cyanFraction: round(
      colorFraction(data, masks.cyan, contract.classifiers.cyan, classifyCyan)
    ),
    roadSpecularCoverage: round(
      roadSpecularCoverage(
        data,
        masks.road,
        luminance,
        integral,
        width,
        height,
        contract.analysis
      )
    ),
    luminanceP05: round(percentile(luminanceValues, 0.05)),
    luminanceP95: round(percentile(luminanceValues, 0.95)),
    luminanceSpread: round(
      percentile(luminanceValues, 0.95) - percentile(luminanceValues, 0.05)
    ),
    maskPixels: Object.fromEntries(
      Object.entries(masks).map(([name, indices]) => [name, indices.length])
    ),
  };
  if (masks.facade) {
    metrics.litWindowFraction = round(
      luminanceFraction(
        luminance,
        masks.facade,
        (value) => value >= contract.analysis.litWindowRelativeLuminanceMinimum
      )
    );
    metrics.darkFacadeFraction = round(
      luminanceFraction(
        luminance,
        masks.facade,
        (value) => value <= contract.analysis.darkFacadeRelativeLuminanceMaximum
      )
    );
  }
  if (masks.unlitFacade && masks.ground) {
    Object.assign(
      metrics,
      measureUnlitFacadeReadability(
        luminance,
        masks.unlitFacade,
        masks.ground,
        contract.analysis
      )
    );
  }
  return metrics;
};

export const validateReferenceDelta = ({ contractPath, candidatePath }) => {
  const contract = JSON.parse(readFileSync(contractPath, 'utf8'));
  if (
    contract.schemaVersion !== 1 ||
    typeof contract.id !== 'string' ||
    !contract.id.startsWith('get205-reference-delta-')
  ) {
    throw new Error('Unsupported GET-205 reference-delta contract');
  }
  const referencePath = resolve(repositoryRoot, contract.reference);
  const resolvedCandidate = candidatePath ?? resolve(repositoryRoot, contract.candidate);
  const { width, height } = contract.analysis;
  const reference = analyzeImage(
    decodeRgb(referencePath, width, height),
    'reference',
    contract
  );
  const candidate = analyzeImage(
    decodeRgb(resolvedCandidate, width, height),
    'candidate',
    contract
  );
  const ratios = {
    amberFraction: round(ratio(candidate.amberFraction, reference.amberFraction)),
    cyanFraction: round(ratio(candidate.cyanFraction, reference.cyanFraction)),
    roadSpecularCoverage: round(
      ratio(candidate.roadSpecularCoverage, reference.roadSpecularCoverage)
    ),
    luminanceSpread: round(
      ratio(candidate.luminanceSpread, reference.luminanceSpread)
    ),
    luminanceP05: round(
      ratio(candidate.luminanceP05, reference.luminanceP05)
    ),
  };
  if (
    Number.isFinite(reference.litWindowFraction) &&
    Number.isFinite(candidate.litWindowFraction)
  ) {
    ratios.litWindowFraction = round(
      ratio(candidate.litWindowFraction, reference.litWindowFraction)
    );
  }
  if (
    Number.isFinite(reference.unlitFacadeMeanLuminance) &&
    Number.isFinite(candidate.unlitFacadeMeanLuminance)
  ) {
    ratios.unlitFacadeMeanLuminance = round(
      ratio(
        candidate.unlitFacadeMeanLuminance,
        reference.unlitFacadeMeanLuminance
      )
    );
    ratios.unlitFacadeToGroundRatio = round(
      ratio(
        candidate.unlitFacadeToGroundRatio,
        reference.unlitFacadeToGroundRatio
      )
    );
  }
  if (
    Number.isFinite(reference.darkFacadeFraction) &&
    Number.isFinite(candidate.darkFacadeFraction)
  ) {
    ratios.darkFacadeFraction = round(
      ratio(candidate.darkFacadeFraction, reference.darkFacadeFraction)
    );
  }
  const thresholds = contract.thresholds;
  const gates = {
    shadowMeanLabB: {
      pass:
        candidate.shadowMeanLabB < thresholds.shadowMeanLabBMaximum &&
        candidate.shadowMeanLabB - reference.shadowMeanLabB <=
          thresholds.shadowWarmthDeltaMaximum,
      candidate: candidate.shadowMeanLabB,
      reference: reference.shadowMeanLabB,
      maximum: thresholds.shadowMeanLabBMaximum,
      warmthDelta: round(candidate.shadowMeanLabB - reference.shadowMeanLabB),
      warmthDeltaMaximum: thresholds.shadowWarmthDeltaMaximum,
    },
    amberFraction: {
      pass:
        ratios.amberFraction >= (thresholds.amberFractionRatioMinimum ?? 0) &&
        ratios.amberFraction <= thresholds.amberFractionRatioMaximum,
      ratio: ratios.amberFraction,
      minimum: thresholds.amberFractionRatioMinimum ?? 0,
      maximum: thresholds.amberFractionRatioMaximum,
    },
    cyanFraction: {
      pass:
        ratios.cyanFraction >= thresholds.cyanFractionRatioMinimum &&
        ratios.cyanFraction <= thresholds.cyanFractionRatioMaximum,
      ratio: ratios.cyanFraction,
      minimum: thresholds.cyanFractionRatioMinimum,
      maximum: thresholds.cyanFractionRatioMaximum,
    },
    roadSpecularCoverage: {
      pass:
        ratios.roadSpecularCoverage >=
          thresholds.roadSpecularCoverageRatioMinimum &&
        ratios.roadSpecularCoverage <=
          (thresholds.roadSpecularCoverageRatioMaximum ?? Number.POSITIVE_INFINITY),
      ratio: ratios.roadSpecularCoverage,
      minimum: thresholds.roadSpecularCoverageRatioMinimum,
      maximum: thresholds.roadSpecularCoverageRatioMaximum ?? null,
    },
    luminanceSpread: {
      pass:
        ratios.luminanceSpread >= thresholds.luminanceSpreadRatioMinimum &&
        ratios.luminanceSpread <= thresholds.luminanceSpreadRatioMaximum,
      ratio: ratios.luminanceSpread,
      minimum: thresholds.luminanceSpreadRatioMinimum,
      maximum: thresholds.luminanceSpreadRatioMaximum,
    },
    luminanceP05: {
      pass:
        ratios.luminanceP05 >= thresholds.luminanceP05RatioMinimum &&
        ratios.luminanceP05 <= thresholds.luminanceP05RatioMaximum,
      ratio: ratios.luminanceP05,
      minimum: thresholds.luminanceP05RatioMinimum,
      maximum: thresholds.luminanceP05RatioMaximum,
    },
  };
  if (Number.isFinite(ratios.litWindowFraction)) {
    gates.litWindowFraction = {
      pass:
        candidate.litWindowFraction >= thresholds.litWindowFractionAbsoluteMinimum &&
        candidate.litWindowFraction <= thresholds.litWindowFractionTargetMaximum &&
        candidate.litWindowFraction <= thresholds.litWindowFractionAbsoluteMaximum &&
        Number.isFinite(ratios.litWindowFraction),
      candidate: candidate.litWindowFraction,
      reference: reference.litWindowFraction,
      ratio: ratios.litWindowFraction,
      absoluteMinimum: thresholds.litWindowFractionAbsoluteMinimum,
      targetMaximum: thresholds.litWindowFractionTargetMaximum,
      absoluteMaximum: thresholds.litWindowFractionAbsoluteMaximum,
    };
  }
  if (Number.isFinite(ratios.darkFacadeFraction)) {
    gates.darkFacadeFraction = {
      pass:
        ratios.darkFacadeFraction >= thresholds.darkFacadeFractionRatioMinimum &&
        ratios.darkFacadeFraction <= thresholds.darkFacadeFractionRatioMaximum,
      candidate: candidate.darkFacadeFraction,
      reference: reference.darkFacadeFraction,
      ratio: ratios.darkFacadeFraction,
      minimum: thresholds.darkFacadeFractionRatioMinimum,
      maximum: thresholds.darkFacadeFractionRatioMaximum,
    };
  }
  if (Number.isFinite(ratios.unlitFacadeMeanLuminance)) {
    gates.unlitFacadeReadability = {
      pass:
        ratios.unlitFacadeToGroundRatio >=
          thresholds.unlitFacadeToGroundRatioReferenceMinimum &&
        ratios.unlitFacadeMeanLuminance >=
          thresholds.unlitFacadeMeanRatioMinimum,
      candidateMeanLuminance: candidate.unlitFacadeMeanLuminance,
      referenceMeanLuminance: reference.unlitFacadeMeanLuminance,
      meanLuminanceRatio: ratios.unlitFacadeMeanLuminance,
      meanLuminanceRatioMinimum: thresholds.unlitFacadeMeanRatioMinimum,
      candidateGroundMeanLuminance: candidate.groundMeanLuminance,
      candidateToGroundRatio: candidate.unlitFacadeToGroundRatio,
      referenceToGroundRatio: reference.unlitFacadeToGroundRatio,
      candidateToGroundRatioReferenceRatio: ratios.unlitFacadeToGroundRatio,
      candidateToGroundRatioReferenceMinimum:
        thresholds.unlitFacadeToGroundRatioReferenceMinimum,
      unlitFacadePixels: candidate.unlitFacadePixels,
      groundPixels: candidate.groundPixels,
    };
  }
  return {
    schemaVersion: 1,
    id: contract.id,
    contract: contractPath.replace(`${repositoryRoot}/`, ''),
    contractSha256: sha256(contractPath),
    analysis: contract.analysis,
    masks: Object.fromEntries(
      Object.entries(contract.masks).map(([name, mask]) => [name, mask.version])
    ),
    images: {
      reference: {
        path: referencePath.replace(`${repositoryRoot}/`, ''),
        sha256: sha256(referencePath),
      },
      candidate: {
        path: resolvedCandidate.replace(`${repositoryRoot}/`, ''),
        sha256: sha256(resolvedCandidate),
      },
    },
    metrics: { reference, candidate, ratios },
    gates,
    allPass: Object.values(gates).every(({ pass }) => pass),
  };
};

const resolveContractFile = (definition) => {
  const path = resolve(repositoryRoot, definition.path);
  if (!existsSync(path)) throw new Error(`GET-205 density input is missing: ${path}`);
  if (definition.sha256 && sha256(path) !== definition.sha256) {
    throw new Error(`GET-205 density input hash drifted: ${definition.path}`);
  }
  return path;
};

export const validateBuildingDensity = ({
  contractPath,
  candidateMaskPath,
  identityReportPath,
}) => {
  const contract = JSON.parse(readFileSync(contractPath, 'utf8'));
  if (
    contract.schemaVersion !== 2 ||
    contract.id !== 'get205-reference-delta-v2' ||
    contract.mode !== 'massing-building-density'
  ) {
    throw new Error('Unsupported GET-205 massing-density contract');
  }
  const { width, height, maskThreshold } = contract.analysis;
  if (
    !Number.isInteger(width) ||
    !Number.isInteger(height) ||
    width <= 0 ||
    height <= 0 ||
    !Number.isFinite(maskThreshold)
  ) {
    throw new Error('GET-205 massing-density analysis configuration is invalid');
  }

  const referenceImagePath = resolveContractFile(contract.images.reference);
  const candidateImagePath = resolveContractFile(contract.images.candidate);
  const referenceMaskPath = resolveContractFile(contract.masks.reference);
  const resolvedCandidateMask = candidateMaskPath
    ? resolve(candidateMaskPath)
    : resolveContractFile(contract.masks.candidate);
  if (!existsSync(resolvedCandidateMask)) {
    throw new Error(`GET-205 candidate density mask is missing: ${resolvedCandidateMask}`);
  }
  const resolvedIdentityReport = identityReportPath
    ? resolve(identityReportPath)
    : resolveContractFile({ path: contract.identityVisibility.report });
  if (!existsSync(resolvedIdentityReport)) {
    throw new Error(`GET-205 identity visibility report is missing: ${resolvedIdentityReport}`);
  }
  const identityReport = JSON.parse(readFileSync(resolvedIdentityReport, 'utf8'));
  if (
    identityReport.authority !== contract.identityVisibility.authority ||
    identityReport.analysis?.width !== contract.camera.width ||
    identityReport.analysis?.height !== contract.camera.height
  ) {
    throw new Error('GET-205 identity visibility report registration is invalid');
  }

  const totalPixels = width * height;
  const referencePixels = decodeGray(referenceMaskPath, width, height);
  const candidatePixels = decodeGray(resolvedCandidateMask, width, height);
  const referenceFraction = binaryMaskFraction(referencePixels, maskThreshold);
  const candidateFraction = binaryMaskFraction(candidatePixels, maskThreshold);
  const buildingFractionRatio = ratio(candidateFraction, referenceFraction);
  const thresholds = contract.thresholds;
  const gate = {
    pass:
      buildingFractionRatio >= thresholds.buildingFractionRatioMinimum &&
      buildingFractionRatio <= thresholds.buildingFractionRatioMaximum,
    ratio: round(buildingFractionRatio),
    minimum: thresholds.buildingFractionRatioMinimum,
    maximum: thresholds.buildingFractionRatioMaximum,
  };
  const identityGate = validateIdentityVisibility(identityReport, thresholds);

  return {
    schemaVersion: 1,
    id: 'get205-v5-massing-density-report',
    ticket: contract.ticket,
    mode: contract.mode,
    contract: contractPath.replace(`${repositoryRoot}/`, ''),
    contractSha256: sha256(contractPath),
    camera: contract.camera,
    analysis: contract.analysis,
    exclusions: contract.exclusions,
    images: {
      reference: {
        path: referenceImagePath.replace(`${repositoryRoot}/`, ''),
        sha256: sha256(referenceImagePath),
      },
      candidate: {
        path: candidateImagePath.replace(`${repositoryRoot}/`, ''),
        sha256: sha256(candidateImagePath),
      },
    },
    masks: {
      reference: {
        version: contract.masks.reference.version,
        path: referenceMaskPath.replace(`${repositoryRoot}/`, ''),
        sha256: sha256(referenceMaskPath),
      },
      candidate: {
        version: contract.masks.candidate.version,
        authority: contract.masks.candidate.authority,
        path: resolvedCandidateMask.replace(`${repositoryRoot}/`, ''),
        sha256: sha256(resolvedCandidateMask),
      },
    },
    identityVisibility: {
      path: resolvedIdentityReport.replace(`${repositoryRoot}/`, ''),
      sha256: sha256(resolvedIdentityReport),
      authority: identityReport.authority,
    },
    metrics: {
      reference: {
        buildingPixels: Math.round(referenceFraction * totalPixels),
        totalPixels,
        buildingFraction: round(referenceFraction),
      },
      candidate: {
        buildingPixels: Math.round(candidateFraction * totalPixels),
        totalPixels,
        buildingFraction: round(candidateFraction),
      },
      ratios: { buildingFraction: round(buildingFractionRatio) },
      identityVisibility: {
        baselineBuildingPixels: identityReport.baselineBuildingPixels,
        contributions: identityReport.contributions,
      },
    },
    gates: { buildingFraction: gate, identityVisibility: identityGate },
    allPass: gate.pass && identityGate.pass,
  };
};

const main = () => {
  const args = parseArgs(process.argv.slice(2));
  const report = args.mode === 'massing'
    ? validateBuildingDensity({
        contractPath: args.contract,
        candidateMaskPath: args.candidate,
        identityReportPath: args.identityReport,
      })
    : validateReferenceDelta({
        contractPath: args.contract,
        candidatePath: args.candidate,
      });
  const serialized = `${JSON.stringify(report, null, 2)}\n`;
  if (args.output) {
    mkdirSync(dirname(args.output), { recursive: true });
    writeFileSync(args.output, serialized);
  }
  process.stdout.write(serialized);
  if (!report.allPass) process.exitCode = 1;
};

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(resolve(process.argv[1])).href
) {
  main();
}
