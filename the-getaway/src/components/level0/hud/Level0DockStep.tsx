import type { Level0CurrentStep } from '../../../game/level0/episode/currentStep';
import './Level0DockStep.css';

export interface Level0DockStepAction {
  key: string;
  testId: string;
  label: string;
  disabled: boolean;
  title?: string;
  onClick: () => void;
}

export interface Level0DockStepProps {
  step: Level0CurrentStep;
  ukrainian: boolean;
  /** Extra buttons under the step; the safehouse actions live inside the safehouse. */
  actions?: readonly Level0DockStepAction[];
}

const Level0DockStep = ({ step, ukrainian, actions = [] }: Level0DockStepProps) => (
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
      {actions.length > 0 ? (
        <div className="level0-dock-lane__row level0-dock-step__actions">
          {actions.map((action) => (
            <button
              type="button"
              key={action.key}
              className="level0-dock-btn"
              data-testid={action.testId}
              disabled={action.disabled}
              title={action.title}
              onClick={action.onClick}
            >
              {action.label}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  </section>
);

export default Level0DockStep;
