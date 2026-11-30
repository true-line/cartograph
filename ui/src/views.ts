/** Primary surfaces of the IDE shell. The first eight remain the stable
 *  Cmd/Ctrl+1–8 destinations and every one is in the command palette. The
 *  rail shows the shorter labelled path in `RAIL_ITEMS`. */

export type SurfaceView =
  | 'workspace'
  | 'atlas'
  | 'flows'
  | 'spec'
  | 'gaps'
  | 'prov'
  | 'jobs'
  | 'settings'
  | 'agent-chats'
  // The ingest flow (handoff §Screens 1–3): routed views, not rail surfaces.
  | 'connect'
  | 'preflight'
  | 'recover'
  | 'investigations'
  // In-app Help (#154): reachable from menu, palette, header, and '?'.
  | 'packets'
  | 'help';

export interface SurfaceDef {
  id: SurfaceView;
  label: string;
  /** Material Symbols Outlined glyph name. */
  icon: string;
  /** One-line purpose shown in the command palette. */
  hint: string;
}

export const SURFACES: readonly SurfaceDef[] = [
  {
    id: 'workspace',
    label: 'Workspace',
    icon: 'space_dashboard',
    hint: 'Recovery outcome and artifacts',
  },
  { id: 'atlas', label: 'Atlas', icon: 'map', hint: 'System topology graph' },
  { id: 'flows', label: 'Flows', icon: 'account_tree', hint: 'Business-flow inspector' },
  {
    id: 'spec',
    label: 'Spec Workbench',
    icon: 'description',
    hint: 'Read and curate the recovered spec',
  },
  { id: 'gaps', label: 'Gaps & Drift', icon: 'report', hint: 'Open findings register' },
  {
    id: 'prov',
    label: 'Provenance & Eval',
    icon: 'analytics',
    hint: 'Tier distribution and quality gates',
  },
  { id: 'jobs', label: 'Jobs', icon: 'terminal', hint: 'Durable background work' },
  { id: 'settings', label: 'Settings', icon: 'settings', hint: 'Tiers, providers, egress' },
  { id: 'agent-chats', label: 'Agent Chats', icon: 'forum', hint: 'Saved specialist conversations' },
] as const;

/** Breadcrumb labels for the ingest-flow views (not on the rail/palette). */
const INGEST_LABELS: Partial<Record<SurfaceView, string>> = {
  connect: 'Connect',
  preflight: 'Preflight',
  recover: 'Recover',
};

export function surfaceLabel(view: SurfaceView): string {
  if (view === 'packets') return 'Agent work packets';
  if (view === 'help') return 'Help';
  if (view === 'investigations') return 'Investigations';
  return (
    INGEST_LABELS[view] ?? SURFACES.find((surface) => surface.id === view)?.label ?? view
  );
}

/** One labelled destination on the left rail (AC-2001). */
export interface RailItem {
  /** The view the item opens. */
  id: SurfaceView;
  label: string;
  /** Material Symbols Outlined glyph name. */
  icon: string;
  /** One-line purpose, shown as the tooltip. */
  hint: string;
  /** Every view that lights this item, the opened one included. */
  views: readonly SurfaceView[];
}

/** The main path, in the order a person works through it. The surfaces an
 *  item does not open directly stay reachable from the command palette and
 *  their Ctrl/Cmd+number shortcuts. */
export const RAIL_ITEMS: readonly RailItem[] = [
  {
    id: 'workspace',
    label: 'Home',
    icon: 'home',
    hint: 'Where things stand and what to do next',
    views: ['workspace', 'connect', 'preflight', 'recover'],
  },
  { id: 'gaps', label: 'Fix links', icon: 'link_off', hint: 'Missing links that need you', views: ['gaps'] },
  { id: 'spec', label: 'Drafts', icon: 'description', hint: 'Read and review the recovered documents', views: ['spec', 'packets'] },
  {
    id: 'atlas',
    label: 'Explore',
    icon: 'map',
    hint: 'The map, flows, sources and activity',
    views: ['atlas', 'flows', 'prov', 'jobs'],
  },
  {
    id: 'agent-chats',
    label: 'Ask',
    icon: 'chat',
    hint: 'Ask an agent and read saved answers',
    views: ['agent-chats', 'investigations'],
  },
] as const;

/** One tab of Explore (AC-2005): a plain name for an existing surface. */
export interface ExploreTab {
  id: SurfaceView;
  label: string;
  /** What the tab is for, as the sentence above it. */
  sentence: string;
}

/** The four surfaces under Explore, in the order a person reads a system:
 *  the whole picture, one path through it, where a fact came from, and what
 *  is running. */
export const EXPLORE_TABS: readonly ExploreTab[] = [
  { id: 'atlas', label: 'Map', sentence: 'See how your screens, APIs, and storage connect.' },
  { id: 'flows', label: 'Flows', sentence: 'Follow one request from start to finish.' },
  { id: 'prov', label: 'Sources', sentence: 'See where each fact came from.' },
  { id: 'jobs', label: 'Activity', sentence: 'See what the scanner and the agents are doing.' },
] as const;

/** The Explore tab a view is, if it is one. */
export function exploreTab(view: SurfaceView): ExploreTab | null {
  return EXPLORE_TABS.find((tab) => tab.id === view) ?? null;
}

/** Settings sits apart, at the bottom of the rail. */
export const RAIL_SETTINGS: RailItem = {
  id: 'settings',
  label: 'Settings',
  icon: 'settings',
  hint: 'Privacy, AI providers and preferences',
  views: ['settings'],
};

/** The rail item to highlight for a view: the view its item opens. A view on
 *  no item (Help) lights nothing. */
export function railSurface(view: SurfaceView): SurfaceView {
  return [...RAIL_ITEMS, RAIL_SETTINGS].find((item) => item.views.includes(view))?.id ?? view;
}
