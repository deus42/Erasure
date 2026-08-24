import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const repositoryRoot = resolve(__dirname, '../../../../../..');
const sceneSource = readFileSync(
  resolve(repositoryRoot, 'the-getaway/src/game/level0/scene/Level0Scene.ts'),
  'utf8'
);
const canvasSource = readFileSync(
  resolve(repositoryRoot, 'the-getaway/src/components/level0/Level0GameCanvas.tsx'),
  'utf8'
);

describe('GET-205 Level 0 scene integration', () => {
  it('loads the run phase and delegates prefetch, stale-load, and crossfade control', () => {
    expect(sceneSource).toContain('resolveGet205LightingLayers');
    expect(sceneSource).toContain('Get205LightingTransitionController');
    expect(sceneSource).toContain('run.worldClock.phase');
    expect(sceneSource).toContain('run.worldClock.currentMinute');
    expect(sceneSource).toContain('GET205_LIGHTING_DIAGNOSTIC_EVENT');
  });

  it('retires tint and atmosphere overlays as environment color authorities', () => {
    expect(sceneSource).not.toContain('GET205_HIDZU_SCHEDULE_TREATMENTS');
    expect(sceneSource).not.toContain('GET205_ATMOSPHERE_COLORS');
    expect(sceneSource).not.toContain('scheduleAtmosphere');
    expect(sceneSource).not.toMatch(/setTint\(treatment\.tint\)/);
  });

  it('keeps same-source GET-205 cutouts opaque for honest hard occlusion', () => {
    expect(sceneSource).toContain(
      'revealAlpha: isGet205RuntimeVisual(activeVisual) ? 1 : 0.24'
    );
  });

  it('shows an explicit initial-state failure without marking the scene ready', () => {
    expect(sceneSource).toContain('runtime.onSceneFailure');
    expect(sceneSource).toContain('ENVIRONMENT LOAD FAILED');
    expect(canvasSource).toContain('data-testid="level0-scene-failure"');
    expect(canvasSource).toContain('role="alert"');
  });

  it('reports the selected production runtime and live player position for route proof', () => {
    expect(canvasSource).toContain('data-runtime={LEVEL0_RUNTIME_VISUAL.id}');
    expect(canvasSource).toContain('data-player-x={run.player.position.x}');
    expect(canvasSource).toContain('data-player-y={run.player.position.y}');
    expect(canvasSource).not.toContain('data-runtime="get204-four-block-source-v1"');
  });
});
