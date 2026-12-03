import type { Level0CurrentStep } from '../../../game/level0/episode/currentStep';
import './Level0HudGoal.css';

export interface Level0HudGoalProps {
  step: Level0CurrentStep;
  ukrainian: boolean;
  /** In Observation the goal gives way to a thin line that says how to return. */
  observationActive: boolean;
}

/** Top centre, on a slim smoked-glass plate: the current goal behind an amber dot with a one-line hint under it, or the Observation line while it is on. */
const Level0HudGoal = ({ step, ukrainian, observationActive }: Level0HudGoalProps) => {
  if (observationActive) {
    return (
      <section className="level0-hud-goal level0-hud-goal--observation" data-testid="level0-observation-overlay">
        <strong>{ukrainian ? 'Спостереження' : 'Observation'}</strong>
        <span>
          {ukrainian
            ? 'Перетягуйте для огляду · колесо змінює масштаб · O — назад'
            : 'Drag to pan · wheel to zoom · O to return'}
        </span>
      </section>
    );
  }
  return (
    <section
      className="level0-hud-goal"
      data-testid="level0-goal"
      data-step={step.number}
      aria-label={ukrainian ? `Мета ${step.number} з 5` : `Goal ${step.number} of 5`}
    >
      <i className="level0-hud-goal__dot" aria-hidden="true" />
      <span className="level0-hud-goal__text">
        <b data-testid="level0-step-title">{step.title}</b>
        {step.hint ? <span className="level0-hud-goal__hint" data-testid="level0-step-hint">{step.hint}</span> : null}
      </span>
      <span className="level0-hud-goal__step" aria-hidden="true">{step.number}/5</span>
    </section>
  );
};

export default Level0HudGoal;
