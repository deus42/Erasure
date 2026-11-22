import type { Level0CurrentStep } from '../../../game/level0/episode/currentStep';
import './Level0DockStep.css';

export interface Level0DockStepProps {
  step: Level0CurrentStep;
  ukrainian: boolean;
}

const Level0DockStep = ({ step, ukrainian }: Level0DockStepProps) => (
  <section className="level0-dock-lane level0-dock-step" data-testid="level0-dock-step" data-step={step.number}>
    <div className="level0-dock-lane__head">
      <span className="level0-dock-lane__cap">{ukrainian ? 'Поточний крок' : 'Current step'}</span>
      <span className="level0-dock-step__pips" aria-label={`${step.number} / 5`}>
        {[1, 2, 3, 4, 5].map((index) => (
          <i
            key={index}
            className={index < step.number ? 'is-done' : index === step.number ? 'is-now' : undefined}
          />
        ))}
        <em>{step.number} / 5</em>
      </span>
    </div>
    <div className="level0-dock-lane__body">
      <div className="level0-dock-step__card">
        <div className="level0-dock-step__title" data-testid="level0-step-title">{step.title}</div>
        {step.hint ? <div className="level0-dock-step__hint">{step.hint}</div> : null}
      </div>
    </div>
  </section>
);

export default Level0DockStep;
