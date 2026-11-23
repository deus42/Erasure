import type { Level0CurrentStep } from '../../../game/level0/episode/currentStep';
import './Level0HudGoal.css';

export interface Level0HudGoalProps {
  step: Level0CurrentStep;
  ukrainian: boolean;
  /** In Observation the goal gives way to a thin line that says how to return. */
  observationActive: boolean;
}

/** Top-centre capsule: the current goal, or the Observation line while it is on. */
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
      title={step.hint || undefined}
    >
      <svg className="level0-hud-goal__flag" viewBox="0 0 24 24" aria-hidden="true">
        <path d="M6 21V4h11l-2 4 2 4H6" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
      </svg>
      <div className="level0-hud-goal__text">
        <span className="level0-hud-goal__cap">
          {ukrainian ? 'Мета' : 'Goal'} <em>{step.number} / 5</em>
        </span>
        <b data-testid="level0-step-title">{step.title}</b>
      </div>
    </section>
  );
};

export default Level0HudGoal;
