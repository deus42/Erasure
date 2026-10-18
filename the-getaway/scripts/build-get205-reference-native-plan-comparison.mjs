import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export const createPlanComparisonSvg = ({
  referenceData,
  planData,
  referenceMediaType = 'image/png',
  planMediaType = 'image/png',
  referenceLabel = 'REFERENCE 2 · COMPOSITION AUTHORITY',
  planLabel = 'V6 · DIMENSIONED PLAN SEED',
}) => `<svg xmlns="http://www.w3.org/2000/svg" width="2880" height="900" viewBox="0 0 2880 900" role="img" aria-label="Reference 2 compared with the GET-205 v6 dimensioned plan">
  <rect width="2880" height="900" fill="#050b11"/>
  <image data-side="reference" href="data:${referenceMediaType};base64,${referenceData}" x="0" y="0" width="1440" height="900" preserveAspectRatio="xMidYMid meet"/>
  <image data-side="plan" href="data:${planMediaType};base64,${planData}" x="1440" y="0" width="1440" height="900" preserveAspectRatio="xMidYMid meet"/>
  <rect x="0" y="0" width="1440" height="60" fill="#050b11" fill-opacity="0.9"/>
  <rect x="1440" y="0" width="1440" height="60" fill="#050b11" fill-opacity="0.9"/>
  <text x="28" y="39" fill="#f2f6fa" font-family="Inter, system-ui, sans-serif" font-size="24" font-weight="800">${referenceLabel}</text>
  <text x="1468" y="39" fill="#f2f6fa" font-family="Inter, system-ui, sans-serif" font-size="24" font-weight="800">${planLabel}</text>
  <line x1="1440" y1="0" x2="1440" y2="900" stroke="#7fd0e8" stroke-width="4"/>
</svg>`;

const isDirectRun = () => {
  const ownPath = fileURLToPath(import.meta.url);
  return process.argv[1] && resolve(process.argv[1]) === ownPath;
};

if (isDirectRun()) {
  const repositoryRoot = resolve(import.meta.dirname, '../..');
  const reference = resolve(repositoryRoot, 'art/references/get205/kitbash-reference2-blend-concept-v1.png');
  const plan = resolve(repositoryRoot, 'art/references/get205/v6-reference-native-dimensioned-plan-2400x1600.png');
  const output = resolve(repositoryRoot, 'art/references/get205/.generated/reference-native-v6-plan/v6-reference-native-plan-vs-reference2.svg');
  const svg = createPlanComparisonSvg({
    referenceData: readFileSync(reference).toString('base64'),
    planData: readFileSync(plan).toString('base64'),
  });
  writeFileSync(output, `${svg}\n`);
  process.stdout.write(`${JSON.stringify({ reference, plan, output }, null, 2)}\n`);
}
