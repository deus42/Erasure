import type { ReactNode } from 'react';
import './Level0Dock.css';

export interface Level0DockProps {
  children: ReactNode;
}

// The scene measures `.level0-runtime__dock` and ends the camera above it (V2 §V2b).
const Level0Dock = ({ children }: Level0DockProps) => (
  <section className="level0-runtime__dock level0-dock" data-testid="level0-dock">
    <div className="level0-dock__grid">{children}</div>
  </section>
);

export default Level0Dock;
