import { useEffect, useRef, useState } from 'react';
import { HIDZU_ACCEPTED_GEOMETRY } from '../../../game/level0/episode/hidzuAcceptedGeometry';
import { operationKnownMarkers } from '../../../game/level0/episode/hidzuKnowledge';
import { LOGISTICS_CAMERAS } from '../../../game/level0/episode/hidzuNetwork';
import type { WorldPoint } from '../../../game/level0/layout/types';
import type { Level0RunState } from '../../../game/level0/runtime/types';
import './Level0DockMap.css';

// Frame in pixels of the block picture: the playable streets around the crossing.
const VIEW = { x: 180, y: 360, width: 1240, height: 480 };
const CAMERA_IDS = new Set<string>(LOGISTICS_CAMERAS.map((camera) => camera.id));
const FRAME_SCALE = 108 / VIEW.height;

const outline = (polygon: readonly WorldPoint[]): string =>
  polygon.map((point) => {
    const at = project(point);
    return `${at.x.toFixed(1)},${at.y.toFixed(1)}`;
  }).join(' ');

const project = (point: WorldPoint): WorldPoint => {
  const { origin, axisX, axisY } = HIDZU_ACCEPTED_GEOMETRY;
  return {
    x: origin.x + (axisX.x - origin.x) * point.x + (axisY.x - origin.x) * point.y,
    y: origin.y + (axisX.y - origin.y) * point.x + (axisY.y - origin.y) * point.y,
  };
};

// The district itself, as on the May 2026 minimap: pavements and building footprints.
// No routes (GDR-UI-003).
const PAVEMENTS = HIDZU_ACCEPTED_GEOMETRY.pavements.map((pavement) => outline(pavement.polygon));
const BUILDINGS = HIDZU_ACCEPTED_GEOMETRY.footprints.map((footprint) => ({
  id: footprint.id,
  points: outline(footprint.polygon),
}));

export interface Level0DockMapProps {
  run: Level0RunState;
  ukrainian: boolean;
  targets: readonly string[];
}

const Level0DockMap = ({ run, ukrainian, targets }: Level0DockMapProps) => {
  const svgRef = useRef<SVGSVGElement>(null);
  // Schematic scale in CSS pixels per picture pixel; sizes below are given in CSS pixels.
  const [scale, setScale] = useState(FRAME_SCALE);

  useEffect(() => {
    const svg = svgRef.current;
    if (!svg || typeof ResizeObserver === 'undefined') return undefined;
    const measure = () => {
      const box = svg.getBoundingClientRect();
      if (box.width > 0 && box.height > 0) {
        setScale(Math.min(box.width / VIEW.width, box.height / VIEW.height));
      }
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(svg);
    return () => observer.disconnect();
  }, []);

  const px = (css: number) => css / scale;
  const markers = operationKnownMarkers(run, ukrainian).filter((marker) => !marker.id.startsWith('hide.'));
  const hero = project(run.hidzuEpisode?.position ?? run.player.position);
  const side = px(6);
  const triangleHeight = (side * Math.sqrt(3)) / 2;

  return (
    <section className="level0-dock-lane level0-dock-map" data-testid="level0-dock-map">
      <div className="level0-dock-lane__head">
        <span className="level0-dock-lane__cap">{ukrainian ? 'Мапа' : 'Map'}</span>
        <span className="level0-dock-map__known">{ukrainian ? 'Відомі місця' : 'Known places'}</span>
      </div>
      <div className="level0-dock-lane__body">
        <svg
          ref={svgRef}
          viewBox={`${VIEW.x} ${VIEW.y} ${VIEW.width} ${VIEW.height}`}
          preserveAspectRatio="xMidYMid meet"
          role="img"
          aria-label={ukrainian ? 'Відомі місця' : 'Known places'}
        >
          {PAVEMENTS.map((points, index) => (
            <polygon key={`pavement-${index}`} className="level0-dock-map__pavement" points={points} />
          ))}
          {BUILDINGS.map((building) => (
            <polygon
              key={building.id}
              className="level0-dock-map__building"
              points={building.points}
              strokeWidth={px(1)}
            />
          ))}
          {markers.map((marker) => {
            const at = project(marker.position);
            if (CAMERA_IDS.has(marker.id)) {
              return (
                <polygon
                  key={marker.id}
                  className="level0-dock-map__camera"
                  data-marker={marker.id}
                  points={[
                    `${at.x},${at.y - (triangleHeight * 2) / 3}`,
                    `${at.x - side / 2},${at.y + triangleHeight / 3}`,
                    `${at.x + side / 2},${at.y + triangleHeight / 3}`,
                  ].join(' ')}
                />
              );
            }
            const target = targets.includes(marker.id);
            return (
              <g key={marker.id} data-marker={marker.id}>
                {marker.exact ? (
                  <circle
                    className={target ? 'level0-dock-map__place is-target' : 'level0-dock-map__place'}
                    cx={at.x}
                    cy={at.y}
                    r={px(3)}
                  />
                ) : (
                  <circle
                    className="level0-dock-map__area"
                    cx={at.x}
                    cy={at.y}
                    r={px(10)}
                    strokeWidth={px(1.5)}
                    strokeDasharray={`${px(3)} ${px(2)}`}
                  />
                )}
                <text
                  className="level0-dock-map__label"
                  x={at.x + px(marker.exact ? 7 : 12)}
                  y={at.y - px(4)}
                  fontSize={px(11)}
                >
                  {marker.label}
                </text>
              </g>
            );
          })}
          <circle
            className="level0-dock-map__hero"
            data-marker="hero"
            cx={hero.x}
            cy={hero.y}
            r={px(4)}
            strokeWidth={px(1.5)}
          />
        </svg>
      </div>
    </section>
  );
};

export default Level0DockMap;
