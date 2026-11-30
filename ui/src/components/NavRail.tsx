import { useId } from 'react';
import { IS_MAC } from '../shortcuts';
import { RAIL_ITEMS, RAIL_SETTINGS, type RailItem, type SurfaceView } from '../views';

export interface NavRailProps {
  active: SurfaceView;
  knownUnreadSavedResults?: number;
  unreadChecksIncomplete?: boolean;
  onNavigate: (view: SurfaceView) => void;
  onOpenPalette: () => void;
}

/** Left rail (80px): logo tile, the five labelled steps of the main path, and
 *  the command palette launcher and Settings at the bottom (AC-2001). Every
 *  destination shows its name, and `aria-label` repeats it so an unread
 *  description never becomes part of the name; only the launcher is icon-only. */
export function NavRail({ active, onNavigate, onOpenPalette, knownUnreadSavedResults = 0, unreadChecksIncomplete = false }: NavRailProps) {
  const unreadDescriptionId = useId();
  const showUnread = knownUnreadSavedResults > 0 || unreadChecksIncomplete;
  const description = `Known unread saved results: ${knownUnreadSavedResults}.${unreadChecksIncomplete ? ' Some saved-result checks are incomplete.' : ''}`;
  const item = (entry: RailItem, extraClass = '') => {
    const unread = entry.id === 'agent-chats' && showUnread;
    return (
      <button
        key={entry.id}
        type="button"
        className={`nav-btn${entry.id === active ? ' active' : ''}${extraClass}`}
        title={entry.hint}
        aria-label={entry.label}
        aria-describedby={unread ? unreadDescriptionId : undefined}
        aria-current={entry.id === active ? 'page' : undefined}
        onClick={() => onNavigate(entry.id)}
      >
        <span className="material-symbols-outlined" aria-hidden="true">
          {entry.icon}
        </span>
        <span className="nav-label">{entry.label}</span>
        {unread && <>
          <span className="nav-saved-result-badge" aria-hidden="true" title={description}>
            {knownUnreadSavedResults > 0 ? knownUnreadSavedResults : ''}{unreadChecksIncomplete ? '?' : ''}
          </span>
          <span id={unreadDescriptionId} className="nav-unread-description">{description}</span>
        </>}
      </button>
    );
  };
  return (
    <nav className="nav-rail" aria-label="Primary surfaces">
      <div className="nav-logo" aria-hidden="true" />
      {RAIL_ITEMS.map((entry) => item(entry))}
      <button
        type="button"
        className="nav-btn nav-palette"
        title={`Command palette (${IS_MAC ? '⌘K' : 'Ctrl+K'})`}
        aria-label="Command palette"
        onClick={onOpenPalette}
      >
        <span className="material-symbols-outlined" aria-hidden="true">
          search
        </span>
      </button>
      {item(RAIL_SETTINGS)}
    </nav>
  );
}
