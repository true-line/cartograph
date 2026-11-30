import { describe, expect, it } from 'vitest';
import { EXPLORE_TABS, exploreTab, RAIL_ITEMS, RAIL_SETTINGS, railSurface, SURFACES, type SurfaceView } from './views';

// AC-2001: the rail is five named steps plus Settings, and every view lights
// the step it belongs to.
describe('rail', () => {
  it('lists the main path in order, with Settings apart', () => {
    expect(RAIL_ITEMS.map((item) => item.label)).toEqual(['Home', 'Fix links', 'Drafts', 'Explore', 'Ask']);
    expect(RAIL_ITEMS.map((item) => item.id)).toEqual(['workspace', 'gaps', 'spec', 'atlas', 'agent-chats']);
    expect(RAIL_SETTINGS.label).toBe('Settings');
  });

  it('lights the step each view belongs to', () => {
    const lit: Array<[SurfaceView, SurfaceView]> = [
      ['workspace', 'workspace'], ['connect', 'workspace'], ['preflight', 'workspace'], ['recover', 'workspace'],
      ['gaps', 'gaps'],
      ['spec', 'spec'], ['packets', 'spec'],
      ['atlas', 'atlas'], ['flows', 'atlas'], ['prov', 'atlas'], ['jobs', 'atlas'],
      ['agent-chats', 'agent-chats'], ['investigations', 'agent-chats'],
      ['settings', 'settings'],
    ];
    for (const [view, item] of lit) expect(railSurface(view)).toBe(item);
    // Help belongs to no step, so nothing is lit.
    expect(railSurface('help')).toBe('help');
  });

  it('gives each view to at most one step and opens a view the step lights', () => {
    const all = [...RAIL_ITEMS, RAIL_SETTINGS];
    const views = all.flatMap((item) => item.views);
    expect(new Set(views).size).toBe(views.length);
    for (const item of all) expect(item.views).toContain(item.id);
  });

  it('keeps the eight shortcut surfaces in their order', () => {
    expect(SURFACES.slice(0, 8).map((surface) => surface.id)).toEqual([
      'workspace', 'atlas', 'flows', 'spec', 'gaps', 'prov', 'jobs', 'settings',
    ]);
  });

  // AC-2005: Explore's tabs are exactly the views that light Explore.
  it('gives Explore one tab per view it lights', () => {
    expect(EXPLORE_TABS.map((tab) => tab.label)).toEqual(['Map', 'Flows', 'Sources', 'Activity']);
    const explore = RAIL_ITEMS.find((item) => item.label === 'Explore');
    expect(EXPLORE_TABS.map((tab) => tab.id)).toEqual(explore?.views);
    expect(exploreTab('prov')?.label).toBe('Sources');
    expect(exploreTab('workspace')).toBeNull();
  });
});
