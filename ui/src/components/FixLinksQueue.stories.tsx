import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fn, userEvent, waitFor, within } from 'storybook/test';
import { FixLinksQueue } from './FixLinksQueue';
import type { Provenance, SpecAssertion, StagedProposal } from '../store';

const GAP_PROVENANCE: Provenance = {
  tier: 'Deterministic',
  confidence_tier: 'Gap',
  evidence: [
    { repo: 'local/image-trail', path: 'src/background.ts', byte_start: 100, byte_end: 180, commit_sha: 'workdir' },
  ],
  extractor_id: 't0.adapter-ts',
  content_hash: 'c'.repeat(64),
};

function gap(key: string, summary: string): SpecAssertion {
  return { id: `node:gap:${key}`, subject_id: `gap:${key}`, subject_kind: 'Gap', summary, provenance: GAP_PROVENANCE };
}

const GAPS: SpecAssertion[] = [
  gap('upload', 'Upload request: target computed from a dynamic path'),
  gap('save', 'Save click: injected script not linkable'),
  gap('bridge', 'Bridge message: listener name computed at runtime'),
];

function suggestion(gapKey: string, decision: StagedProposal['review_decision'] = null): StagedProposal {
  return {
    gap_id: `gap:${gapKey}`,
    source_id: 'sym:captureButton',
    target_id: 'sym:uploadCapturedImage',
    edge_label: 'CALLS',
    annotation: 'Calls uploadCapturedImage() in the background worker and saves the receipt.',
    basis_hash: 'b'.repeat(64),
    provenance: { ...GAP_PROVENANCE, tier: 'Agentic', confidence_tier: 'InferredWeak', extractor_id: 't3.agent' },
    proposal_id: `proposal:${gapKey}`,
    review_revision: 1,
    review_decision: decision,
    review_note: null,
    evidence_binding: 'per_item',
    context_status: 'awaiting_reconciliation',
    created_at: '2026-11-30T00:00:00Z',
    reviewed_at: decision ? '2026-11-30T00:05:00Z' : null,
  };
}

const meta = {
  title: 'Surfaces/FixLinksQueue',
  component: FixLinksQueue,
  args: {
    gaps: GAPS,
    proposals: [suggestion('upload')],
    onOpenGap: fn(),
    onDecideProposal: fn(async () => true),
    onOpenProposal: fn(),
  },
} satisfies Meta<typeof FixLinksQueue>;

export default meta;
type Story = StoryObj<typeof meta>;

// AC-2003: one link at a time, with the agent's suggestion and its own tier.
export const OneLinkAtATime: Story = {
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText('1 of 3')).toBeVisible();
    await expect(
      canvas.getByRole('heading', { name: 'Confirm 3 links the scanner could not trace on its own.' }),
    ).toBeVisible();
    const card = within(canvas.getByRole('article', { name: 'Missing link 1 of 3' }));
    await expect(card.getByRole('heading', { name: GAPS[0].summary })).toBeVisible();
    await expect(card.getByText('Missing link')).toHaveClass('tier-badge', 'tier-gap');
    // The suggestion keeps the tier it was produced with (R-INT-2); a person
    // is offered no way to choose one.
    const proposal = within(card.getByTestId('fix-links-suggestion'));
    await expect(proposal.getByText('Guess')).toHaveClass('tier-badge', 'tier-inferredweak');
    await expect(proposal.getByText('Guess')).toHaveAccessibleName('Guess, tier T3');
    await expect(card.queryByRole('radio')).not.toBeInTheDocument();
    await expect(proposal.getByText(/It stays a suggestion and is never shown as confirmed/)).toBeVisible();
    // Evidence is collapsed until asked for.
    const evidence = canvasElement.querySelector('details.fix-links-evidence') as HTMLDetailsElement;
    await expect(evidence.open).toBe(false);
    await userEvent.click(card.getByText('Show evidence'));
    await expect(card.getByText('src/background.ts · bytes 100–180')).toBeVisible();

    // The others wait their turn.
    const next = within(canvas.getByRole('list', { name: 'Up next in queue' })).getAllByRole('listitem');
    await expect(next).toHaveLength(2);
    await expect(next[0]).toHaveTextContent(GAPS[1].summary);
    await expect(next[0]).toHaveTextContent('Waiting');

    await userEvent.click(proposal.getByRole('button', { name: 'Accept' }));
    await waitFor(() => expect(args.onDecideProposal).toHaveBeenCalledWith(args.proposals?.[0], 'accepted'));
    await userEvent.click(proposal.getByRole('button', { name: 'Open full review' }));
    await expect(args.onOpenProposal).toHaveBeenCalledWith(args.proposals?.[0]);
  },
};

// AC-2003: with no suggestion the one action looks for one, and says that
// nothing is sent to a cloud AI without approval.
export const NoSuggestionYet: Story = {
  args: { proposals: [] },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    const card = within(canvas.getByRole('article', { name: 'Missing link 1 of 3' }));
    await expect(card.getByText('No suggestion yet.')).toBeVisible();
    await expect(card.getByText(/Nothing is sent to a cloud AI until you see exactly what\s+would be sent and approve it/)).toBeVisible();
    await expect(card.queryByRole('button', { name: 'Accept' })).not.toBeInTheDocument();
    await userEvent.click(card.getByRole('button', { name: 'Find a suggestion' }));
    await expect(args.onOpenGap).toHaveBeenCalledWith(GAPS[0]);
  },
};

// AC-2003: a link the agent may not suggest for offers no search.
export const AgentCannotSuggest: Story = {
  args: {
    proposals: [],
    allowedEdgeLabels: ['CALLS'],
    gaps: [{ ...GAPS[0], edge_label: 'PUBLISHES' }],
  },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText(/An agent cannot suggest this one yet/)).toBeVisible();
    await expect(canvas.queryByRole('button', { name: 'Find a suggestion' })).not.toBeInTheDocument();
    await userEvent.click(canvas.getByRole('button', { name: 'Look at this link' }));
    await expect(args.onOpenGap).toHaveBeenCalledTimes(1);
  },
};

// AC-2003: a gap that is an edge has no resolution step, so it offers no
// search either.
export const EdgeGapOffersNoSearch: Story = {
  args: { proposals: [], gaps: [{ ...GAPS[0], id: 'edge:gap:upload' }] },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await expect(canvas.queryByRole('button', { name: 'Find a suggestion' })).not.toBeInTheDocument();
    await userEvent.click(canvas.getByRole('button', { name: 'Look at this link' }));
    await expect(args.onOpenGap).toHaveBeenCalledTimes(1);
  },
};

// AC-2003: while not every staged suggestion is loaded, a link is never said
// to have none; the action loads the rest.
export const SuggestionsNotAllLoaded: Story = {
  args: { proposals: [], proposalsComplete: false, onLoadProposals: fn() },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText(/Earlier suggestions are not all loaded/)).toBeVisible();
    await expect(canvas.queryByText('No suggestion yet.')).not.toBeInTheDocument();
    await expect(canvas.queryByRole('button', { name: 'Find a suggestion' })).not.toBeInTheDocument();
    await userEvent.click(canvas.getByRole('button', { name: 'Load earlier suggestions' }));
    await expect(args.onLoadProposals).toHaveBeenCalledTimes(1);
  },
};

// AC-2003: Skip moves on without deciding; skipped links come back.
export const SkipComesBack: Story = {
  args: { proposals: [] },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    for (const position of [1, 2, 3]) {
      await expect(canvas.getByText(`${position} of 3`)).toBeVisible();
      await userEvent.click(canvas.getByRole('button', { name: 'Skip' }));
    }
    await expect(canvas.getByRole('heading', { name: 'You have been through every missing link.' })).toBeVisible();
    await expect(canvas.getByText('3 links were skipped and still need you.')).toBeVisible();
    await userEvent.click(canvas.getByRole('button', { name: 'Go through the skipped links' }));
    await expect(canvas.getByText('1 of 3')).toBeVisible();
    await expect(canvas.getByRole('heading', { name: GAPS[0].summary })).toBeVisible();
  },
};

// AC-2003: a refused decision is said, and the link stays current.
export const RefusedDecisionIsShown: Story = {
  args: { onDecideProposal: fn(async () => false) },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('button', { name: 'Not right' }));
    await expect(await canvas.findByRole('alert')).toHaveTextContent('That decision was not recorded.');
    await expect(canvas.getByText('1 of 3')).toBeVisible();
  },
};

// AC-2003: a link whose suggestion was accepted leaves the queue.
export const AcceptedLinksLeaveTheQueue: Story = {
  args: { proposals: [suggestion('upload', 'accepted'), suggestion('save', 'rejected')] },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText('1 of 2')).toBeVisible();
    // A rejected suggestion is not offered again; the link still needs one.
    await expect(canvas.getByRole('heading', { name: GAPS[1].summary })).toBeVisible();
    await expect(canvas.getByText('No suggestion yet.')).toBeVisible();
  },
};

export const NothingNeedsYou: Story = {
  args: { gaps: [], proposals: [] },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole('heading', { name: 'No missing links need you.' })).toBeVisible();
    await expect(canvas.getByText('The scanner traced every link it found.')).toBeVisible();
  },
};
