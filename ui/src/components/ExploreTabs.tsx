import { EXPLORE_TABS, exploreTab, type SurfaceView } from '../views';

export interface ExploreTabsProps {
  /** The view on screen; nothing renders unless it is an Explore tab. */
  active: SurfaceView;
  onNavigate: (view: SurfaceView) => void;
  /** Missing links in the register; the count is the host's. */
  missingLinks?: number;
  onFixLinks?: () => void;
}

/** The head of every Explore screen (AC-2005): one sentence saying what the
 *  tab is for, the four tabs under their plain names, and on the Map a
 *  one-line key to its lines. The key repeats the legend: line style follows
 *  confidence, so an inferred link never looks confirmed (R-INT-2). */
export function ExploreTabs({ active, onNavigate, missingLinks = 0, onFixLinks }: ExploreTabsProps) {
  const tab = exploreTab(active);
  if (!tab) return null;
  return (
    <header className="explore-head" data-testid="explore-head">
      <div className="explore-lead">
        <h2 className="explore-sentence">{tab.sentence}</h2>
        {missingLinks > 0 && onFixLinks && (
          <button type="button" className="explore-fix" onClick={onFixLinks}>
            Fix {missingLinks} missing {missingLinks === 1 ? 'link' : 'links'}
          </button>
        )}
      </div>
      <nav className="explore-tabs" aria-label="Explore">
        {EXPLORE_TABS.map((item) => (
          <button
            key={item.id}
            type="button"
            className={item.id === active ? 'active' : ''}
            aria-current={item.id === active ? 'page' : undefined}
            onClick={() => onNavigate(item.id)}
          >
            {item.label}
          </button>
        ))}
      </nav>
      {active === 'atlas' && (
        <ul className="explore-key" aria-label="What the lines mean">
          <li><span className="legend-line" aria-hidden="true" /> solid = confirmed</li>
          <li><span className="legend-line dotted" aria-hidden="true" /> dotted = likely</li>
          <li><span className="legend-line dashed" aria-hidden="true" /> dashed = guess</li>
          <li><span className="legend-line gap" aria-hidden="true" /> red = missing link</li>
          <li><span className="legend-line bundle" aria-hidden="true" /> thick = links to a closed group</li>
        </ul>
      )}
    </header>
  );
}
