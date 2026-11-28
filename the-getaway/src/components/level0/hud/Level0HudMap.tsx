import type { Level0RunState } from '../../../game/level0/runtime/types';
import Level0DistrictMapSvg from './Level0DistrictMapSvg';
import './Level0HudMap.css';

export interface Level0HudMapProps {
  run: Level0RunState;
  ukrainian: boolean;
  targets: readonly string[];
}

const Level0HudMap = ({ run, ukrainian, targets }: Level0HudMapProps) => (
  <section className="level0-hud-map" data-testid="level0-hud-map">
    <header className="level0-hud-map__head">
      <span>{ukrainian ? 'Квартал HIDZU' : 'HIDZU block'}</span>
    </header>
    <div className="level0-hud-map__body">
      <Level0DistrictMapSvg run={run} ukrainian={ukrainian} targets={targets} />
    </div>
  </section>
);

export default Level0HudMap;
