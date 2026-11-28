import { useLayoutEffect, useRef, useState } from 'react';
import { AUGUST_FOOTPRINTS, AUGUST_STREETS, toPlate as project } from '../../../game/level0/episode/augustGeometry';
import { operationKnownMarkers } from '../../../game/level0/episode/hidzuKnowledge';
import { LOGISTICS_CAMERAS } from '../../../game/level0/episode/hidzuNetwork';
import type { WorldPoint } from '../../../game/level0/layout/types';
import type { Level0RunState } from '../../../game/level0/runtime/types';
import './Level0DistrictMapSvg.css';

// Frame in pixels of the block picture: the playable streets around the crossing.
const VIEW = { x: 80, y: 155, width: 1450, height: 815 };
const CAMERA_IDS = new Set<string>(LOGISTICS_CAMERAS.map((camera) => camera.id));

const outline = (polygon: readonly WorldPoint[]): string =>
  polygon.map((point) => {
    const at = project(point);
    return `${at.x.toFixed(1)},${at.y.toFixed(1)}`;
  }).join(' ');

// The district itself, as on the May 2026 minimap: pavements and building footprints.
// No routes (GDR-UI-003).
const PAVEMENTS = AUGUST_STREETS.map((pavement) => outline(pavement.polygon));
const BUILDINGS = AUGUST_FOOTPRINTS.map((footprint) => ({
  id: footprint.id,
  points: outline(footprint.polygon),
}));

// Labels that would sit on top of a neighbour read to the left of their marker.
const LEFT_LABELS = new Set(['safehouse']);

export interface Level0DistrictMapSvgProps {
  run: Level0RunState;
  ukrainian: boolean;
  /** Ids of the places the current step points at; they show in amber. */
  targets: readonly string[];
  /** Label size in CSS pixels; marker sizes follow it. */
  labelSize?: number;
  className?: string;
}

/**
 * The known-places schematic of the August block: pavements, footprints, known
 * places, cameras and the hero. The HUD minimap and the dossier both draw it.
 */
const Level0DistrictMapSvg = ({ run, ukrainian, targets, labelSize = 11, className }: Level0DistrictMapSvgProps) => {
  const svgRef = useRef<SVGSVGElement>(null);
  // Scale in CSS pixels per picture pixel; sizes below are given in CSS pixels.
  const [scale, setScale] = useState(0);

  // Measured before paint, so labels never flash at the fallback size.
  useLayoutEffect(() => {
    const svg = svgRef.current;
    if (!svg) return undefined;
    const measure = () => {
      const box = svg.getBoundingClientRect();
      if (box.width > 0 && box.height > 0) {
        setScale(Math.min(box.width / VIEW.width, box.height / VIEW.height));
      }
    };
    measure();
    if (typeof ResizeObserver === 'undefined') return undefined;
    const observer = new ResizeObserver(measure);
    observer.observe(svg);
    return () => observer.disconnect();
  }, []);

  // Until the first measurement, assume a 108 px tall frame (the HUD minimap).
  const unit = scale > 0 ? scale : 108 / VIEW.height;
  const px = (css: number) => (css * labelSize) / 11 / unit;
  const markers = operationKnownMarkers(run, ukrainian).filter((marker) => !marker.id.startsWith('hide.'));
  const hero = project(run.hidzuEpisode?.position ?? run.player.position);
  const side = px(6);
  const triangleHeight = (side * Math.sqrt(3)) / 2;

  return (
    <svg
      ref={svgRef}
      className={`level0-district-map${className ? ` ${className}` : ''}`}
      viewBox={`${VIEW.x} ${VIEW.y} ${VIEW.width} ${VIEW.height}`}
      preserveAspectRatio="xMidYMid meet"
      role="img"
      aria-label={ukrainian ? 'Відомі місця; без прокладання маршруту' : 'Known places; no route planning'}
    >
      {PAVEMENTS.map((points, index) => (
        <polygon key={`pavement-${index}`} className="level0-district-map__pavement" points={points} />
      ))}
      {BUILDINGS.map((building) => (
        <polygon
          key={building.id}
          className="level0-district-map__building"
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
              className="level0-district-map__camera"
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
        const left = LEFT_LABELS.has(marker.id);
        return (
          <g key={marker.id} data-marker={marker.id}>
            {marker.exact ? (
              <circle
                className={target ? 'level0-district-map__place is-target' : 'level0-district-map__place'}
                cx={at.x}
                cy={at.y}
                r={px(3)}
              />
            ) : (
              <circle
                className="level0-district-map__area"
                cx={at.x}
                cy={at.y}
                r={px(10)}
                strokeWidth={px(1.5)}
                strokeDasharray={`${px(3)} ${px(2)}`}
              />
            )}
            <text
              className="level0-district-map__label"
              textAnchor={left ? 'end' : 'start'}
              x={at.x + px(left ? -7 : marker.exact ? 7 : 12)}
              y={at.y - px(4)}
              fontSize={px(11)}
            >
              {marker.label}
            </text>
          </g>
        );
      })}
      <circle
        className="level0-district-map__hero"
        data-marker="hero"
        cx={hero.x}
        cy={hero.y}
        r={px(4)}
        strokeWidth={px(1.5)}
      />
    </svg>
  );
};

export default Level0DistrictMapSvg;
