/** What the Home screen says and offers first (AC-2002). Pure, so the one
 *  sentence, the one main action and the "Next up" list always agree. */

export type HomeAction = 'connect' | 'fix-links' | 'review' | 'export';

export interface HomeInput {
  /** The first read of the persisted system is still running. */
  loading: boolean;
  /** A system with at least one recovered fact is loaded. */
  recovered: boolean;
  /** Missing links in the register. */
  missingLinks: number;
  /** Agent suggestions with no decision yet in the loaded page, or null when
   *  that is not known. */
  awaitingReview: number | null;
}

export interface HomeStep {
  action: Exclude<HomeAction, 'connect'>;
  /** Plain statement of the step, with its count when there is one. */
  label: string;
  /** Text of the link that opens the step. */
  linkLabel: string;
  state: 'todo' | 'done' | 'locked';
  /** Why a locked step is locked, or what a done step found. */
  note?: string;
}

export interface HomeStatus {
  /** Short state word shown beside the system name. */
  state: string;
  /** The one status sentence. */
  sentence: string;
  /** The one main action; null while loading. */
  main: { action: HomeAction; label: string } | null;
  /** The ordered path; empty until a system is recovered. */
  steps: HomeStep[];
}

function count(n: number, one: string, many: string): string {
  return `${n} ${n === 1 ? one : many}`;
}

export function homeStatus({ loading, recovered, missingLinks, awaitingReview }: HomeInput): HomeStatus {
  if (!recovered) {
    return loading
      ? { state: 'Loading', sentence: 'Loading your system…', main: null, steps: [] }
      : {
          state: 'Not started',
          sentence: 'Nothing is mapped yet. Connect a codebase to start.',
          main: { action: 'connect', label: 'Connect a target' },
          steps: [],
        };
  }
  const links = Math.max(0, missingLinks);
  const reviews = awaitingReview === null ? null : Math.max(0, awaitingReview);
  const fixStep: HomeStep = links > 0
    ? { action: 'fix-links', label: `Fix ${count(links, 'missing link', 'missing links')}`, linkLabel: 'Fix links', state: 'todo' }
    : { action: 'fix-links', label: 'Fix missing links', linkLabel: 'Fix links', state: 'done', note: 'None left' };
  const reviewStep: HomeStep = reviews === null
    ? { action: 'review', label: 'Review agent suggestions', linkLabel: 'Review', state: 'todo', note: 'Count not loaded yet' }
    : reviews > 0
      ? { action: 'review', label: `Review ${count(reviews, 'agent suggestion', 'agent suggestions')}`, linkLabel: 'Review', state: 'todo' }
      : { action: 'review', label: 'Review agent suggestions', linkLabel: 'Review', state: 'done', note: 'None waiting' };
  const open = [fixStep, reviewStep].filter((step) => step.state === 'todo').length;
  const exportStep: HomeStep = open > 0
    ? { action: 'export', label: 'Export the documents', linkLabel: 'Export', state: 'locked', note: 'Unlocks after steps 1–2' }
    : { action: 'export', label: 'Export the documents', linkLabel: 'Export', state: 'todo' };
  const steps = [fixStep, reviewStep, exportStep];

  if (links > 0) {
    return {
      state: 'Ready to review',
      sentence: `Your map is ready. ${count(links, 'link needs', 'links need')} you before you export.`,
      main: { action: 'fix-links', label: fixStep.label },
      steps,
    };
  }
  if (reviews !== null && reviews > 0) {
    return {
      state: 'Ready to review',
      sentence: `Your map is ready. ${count(reviews, 'agent suggestion is', 'agent suggestions are')} waiting for your review.`,
      main: { action: 'review', label: reviewStep.label },
      steps,
    };
  }
  if (reviews === null) {
    return {
      state: 'Ready to review',
      sentence: 'Your map is ready. Check for agent suggestions before you export.',
      main: { action: 'review', label: reviewStep.label },
      steps,
    };
  }
  return {
    state: 'Ready to export',
    sentence: 'Your map is ready and nothing is waiting on you.',
    main: { action: 'export', label: 'Export the documents' },
    steps,
  };
}
