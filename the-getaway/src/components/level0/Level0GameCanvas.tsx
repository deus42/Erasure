import type { OperationAnchor } from '../../game/level0/episode/hidzuOperation';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import Phaser from 'phaser';
import type { Level0RunState } from '../../game/level0/runtime/types';
import { HidzuEpisodeScene, type HidzuSceneRuntime } from '../../game/level0/scene/HidzuEpisodeScene';
import { HIDZU_EPISODE_VERSION, type HidzuEpisodeState } from '../../game/level0/episode/hidzuEpisode';
import { loadWorldFonts, worldDevicePixelRatio } from '../../game/level0/scene/worldLabels';
import Level0StreetMomentBanner from './Level0StreetMomentBanner';

export interface Level0GameCanvasProps {
  run: Level0RunState | null;
  sceneRevision?: number;
  menuPreview?: boolean;
  titleMenu?: boolean;
  locale: 'en' | 'uk';
  movementPaused: boolean;
  observationActive: boolean;
  georgePresentationVisible: boolean;
  onSceneReady(ready: boolean): void;
  onObservationToggle(): void;
  onOperationInteraction(anchor?: OperationAnchor): void;
  onEpisodeCheckpoint(episode: HidzuEpisodeState): void;
}

const Level0GameCanvas = ({
  run,
  sceneRevision = 0,
  menuPreview = false,
  titleMenu = !run,
  locale,
  movementPaused,
  observationActive,
  georgePresentationVisible,
  onSceneReady,
  onObservationToggle,
  onOperationInteraction,
  onEpisodeCheckpoint,
}: Level0GameCanvasProps) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const gameRef = useRef<Phaser.Game | null>(null);
  const sceneRef = useRef<HidzuEpisodeScene | null>(null);
  const [sceneReady, setSceneReady] = useState(false);
  const [activeRunSynced, setActiveRunSynced] = useState(false);
  const [sceneFailure, setSceneFailure] = useState<string | null>(null);

  const latestRef = useRef({
    run,
    sceneRevision,
    menuPreview,
    titleMenu,
    locale,
    movementPaused,
    observationActive,
    georgePresentationVisible,
    onSceneReady,
    onObservationToggle,
    onOperationInteraction,
    onEpisodeCheckpoint,
  });
  useLayoutEffect(() => {
    latestRef.current = { run, sceneRevision, menuPreview, titleMenu, locale, movementPaused, observationActive, georgePresentationVisible,
      onSceneReady, onObservationToggle, onOperationInteraction, onEpisodeCheckpoint };
  });
  const sessionId = run?.hidzuEpisode ? run.sessionId : undefined;
  useLayoutEffect(() => {
    sceneRef.current?.syncRun(latestRef.current.run, menuPreview, sceneRevision, titleMenu);
  }, [sessionId, sceneRevision, menuPreview, titleMenu]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container || gameRef.current) return undefined;
    let mounted = true;

    const runtime: HidzuSceneRuntime = {
      onOperationInteraction: (anchor) => latestRef.current.onOperationInteraction(anchor),
      onEpisodeCheckpoint: (episode) => latestRef.current.onEpisodeCheckpoint(episode),
      getRun: () => mounted ? latestRef.current.run : null,
      getSceneRevision: () => latestRef.current.sceneRevision,
      isMenuPreview: () => latestRef.current.menuPreview,
      isTitleMenu: () => latestRef.current.titleMenu,
      getLocale: () => latestRef.current.locale,
      onSceneReady: (ready) => {
        if (mounted) {
          setSceneReady(ready);
          if (ready) setSceneFailure(null);
        }
      },
      onActiveRunSynced: (active) => {
        if (!mounted) return;
        setActiveRunSynced(active);
        latestRef.current.onSceneReady(active);
      },
      onSceneFailure: (message) => {
        if (!mounted) return;
        setSceneFailure(message);
        setSceneReady(false);
        setActiveRunSynced(false);
        latestRef.current.onSceneReady(false);
      },
      isMovementPaused: () => latestRef.current.movementPaused,
      isObservationActive: () => latestRef.current.observationActive,
      isGeorgePresentationVisible: () => latestRef.current.georgePresentationVisible,
      onObservationToggle: () => latestRef.current.onObservationToggle(),
    };

    // Block 1, V3: the game renders at the device pixel ratio and is shown at CSS size,
    // so text and the orb stay crisp on Retina screens.
    const dpr = worldDevicePixelRatio();
    let game: Phaser.Game | null = null;
    let resizeFrame: number | null = null;
    const resize = () => {
      if (resizeFrame !== null) window.cancelAnimationFrame(resizeFrame);
      resizeFrame = window.requestAnimationFrame(() => {
        resizeFrame = null;
        const nextWidth = Math.max(1, container.clientWidth);
        const nextHeight = Math.max(1, container.clientHeight);
        game?.scale.resize(nextWidth * dpr, nextHeight * dpr);
      });
    };
    const observer = typeof ResizeObserver === 'undefined'
      ? null
      : new ResizeObserver(resize);

    const start = () => {
      if (!mounted) return;
      const width = Math.max(800, container.clientWidth) * dpr;
      const height = Math.max(540, container.clientHeight) * dpr;
      const scene = new HidzuEpisodeScene(runtime);
      sceneRef.current = scene;
      if (import.meta.env.DEV) {
        (window as unknown as Record<string, unknown>).__level0Scene = scene;
      }
      game = new Phaser.Game({
        type: Phaser.AUTO,
        parent: container,
        width,
        height,
        backgroundColor: '#101215',
        scene: [scene],
        render: {
          antialias: true,
          pixelArt: false,
          roundPixels: false,
          powerPreference: 'high-performance',
        },
        scale: {
          mode: Phaser.Scale.NONE,
          width,
          height,
          zoom: 1 / dpr,
        },
      });
      gameRef.current = game;
      if (import.meta.env.DEV) {
        (window as unknown as Record<string, unknown>).__level0Game = game;
      }
      observer?.observe(container);
      window.addEventListener('resize', resize);
    };
    // Labels never draw in a fallback face: wait for the HUD fonts first.
    void loadWorldFonts().then(start);

    return () => {
      mounted = false;
      sceneRef.current = null;
      latestRef.current.onSceneReady(false);
      if (resizeFrame !== null) window.cancelAnimationFrame(resizeFrame);
      observer?.disconnect();
      window.removeEventListener('resize', resize);
      game?.destroy(true);
      gameRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (!sceneReady) return undefined;
    // React can move the mounted canvas while replacing the menu/loading view
    // without resizing it. Refresh pointer coordinates after that DOM commit.
    const frame = window.requestAnimationFrame(() => gameRef.current?.scale.updateBounds());
    return () => window.cancelAnimationFrame(frame);
  }, [sceneReady]);

  return (
    <div
      ref={containerRef}
      data-testid="level0-game-canvas"
      data-runtime={HIDZU_EPISODE_VERSION}
      data-player-x={run?.player.position.x}
      data-player-y={run?.player.position.y}
      data-scene-ready={String(!menuPreview && sceneReady && activeRunSynced)}
      style={{ position: 'absolute', inset: 0, overflow: 'hidden', background: '#101215' }}
    >
      {sceneFailure ? (
        <div
          data-testid="level0-scene-failure"
          role="alert"
          style={{
            position: 'absolute',
            inset: 0,
            zIndex: 2,
            display: 'grid',
            placeItems: 'center',
            padding: '24px',
            color: '#d8e8ed',
            background: '#070b10',
            font: '600 12px/1.7 monospace',
            letterSpacing: '0.16em',
            textAlign: 'center',
            textTransform: 'uppercase',
            whiteSpace: 'pre-line',
          }}
        >
          {sceneFailure}
        </div>
      ) : !sceneReady ? (
        <div
          data-testid="level0-scene-loading"
          role="status"
          style={{
            position: 'absolute',
            inset: 0,
            zIndex: 2,
            display: 'grid',
            placeItems: 'center',
            color: '#cfc4aa',
            background: '#101215',
            font: '600 12px/1.4 monospace',
            letterSpacing: '0.16em',
            textTransform: 'uppercase',
          }}
        >
          Loading district…
        </div>
      ) : null}
      {sceneReady && run ? <Level0StreetMomentBanner run={run} sceneRevision={sceneRevision} paused={menuPreview || !georgePresentationVisible} /> : null}
    </div>
  );
};

export default Level0GameCanvas;
