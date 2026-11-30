import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fn, userEvent, within } from 'storybook/test';
import { DraftsReview } from './DraftsReview';
import {
  ACTOR_FACT, CAPABILITY_FACT, ELIGIBLE_DRAFT, PENDING_DRAFT, RETURNED_DRAFT, STALE_DRAFT, SUBJECT_SCOPE,
  SUCCESSOR_DRAFT, curatedReadWithDrafts, sectionDocumentFixture,
} from '../sectionDocumentFixtures';

// AC-2004: the Drafts screen leads with the review of what agents drafted.
const meta = {
  title: 'Spec/DraftsReview',
  component: DraftsReview,
  args: {
    document: sectionDocumentFixture(),
    curated: curatedReadWithDrafts(),
    busy: false,
    canReview: true,
    onReview: fn(),
    onExport: fn(),
  },
} satisfies Meta<typeof DraftsReview>;
export default meta;
type Story = StoryObj<typeof meta>;

// AC-2004: progress, one main action, sections with what each needs, and one
// draft in plain sentences with its ids out of the way.
export const ReviewLeadsTheScreen: Story = {
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText('3 of 5 drafts reviewed')).toBeVisible();
    await expect(canvas.getByRole('progressbar', { name: 'Drafts reviewed' })).toHaveValue(3);
    await expect(
      canvas.getByRole('heading', { name: 'Review the drafted sections before you export.' }),
    ).toBeVisible();
    // Export waits for the review; the main action is the next draft.
    await expect(canvas.getByRole('button', { name: 'Export the documents' })).toBeDisabled();
    await expect(canvas.getByText(/Available when every draft is reviewed\. 2 drafts are waiting\./)).toBeVisible();

    const sections = within(canvas.getByRole('navigation', { name: 'Drafted sections' }));
    const rows = sections.getAllByRole('button').map((button) => button.textContent);
    await expect(rows).toEqual([
      'Purpose and scope of the systemNeeds your review',
      'Actors and rolesReady',
      'CapabilitiesNeeds your review',
    ]);
    await expect(sections.getByText('3 drafted · 2 not yet')).toBeVisible();

    // The first waiting draft is open: plain sentences, no ids.
    const card = within(canvas.getByRole('article', { name: 'Purpose and scope of the system' }));
    await expect(card.getByText('The system takes orders and payments.')).toBeVisible();
    await expect(card.queryByText(CAPABILITY_FACT)).not.toBeInTheDocument();
    // R-INT-2: an agent's draft is a guess, and the card says acceptance
    // does not change that.
    await expect(card.getByText('Guess')).toHaveAccessibleName('Guess, tier T3');
    await expect(card.getByText(/still marked as a guess/)).toBeVisible();

    await userEvent.click(card.getByRole('button', { name: 'Accept' }));
    await expect(args.onReview).toHaveBeenLastCalledWith(SUCCESSOR_DRAFT, 'accepted', null);
    // This draft replaces a returned one. The host does not let such a
    // draft be returned again, so the second action is Reject.
    await expect(card.queryByRole('button', { name: 'Return to agent' })).not.toBeInTheDocument();
    await userEvent.click(card.getByRole('button', { name: 'Reject' }));
    await expect(args.onReview).toHaveBeenLastCalledWith(SUCCESSOR_DRAFT, 'rejected', null);
  },
};

// AC-2004: "Review next draft" walks the waiting drafts and comes round.
export const ReviewNextWalksTheWaitingDrafts: Story = {
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('button', { name: 'Review next draft' }));
    const card = within(canvas.getByRole('article', { name: 'Capabilities' }));
    await expect(card.getByText('An administrator can check out an order.')).toBeVisible();
    await userEvent.click(card.getByRole('button', { name: 'Accept' }));
    await expect(args.onReview).toHaveBeenLastCalledWith(PENDING_DRAFT, 'accepted', null);
    // A first draft can go back to the agent.
    await userEvent.click(card.getByRole('button', { name: 'Return to agent' }));
    await expect(args.onReview).toHaveBeenLastCalledWith(PENDING_DRAFT, 'returned', null);
    await userEvent.click(canvas.getByRole('button', { name: 'Review next draft' }));
    await expect(canvas.getByRole('article', { name: 'Purpose and scope of the system' })).toBeVisible();
  },
};

// AC-2004: ids are one click away, never in the way.
export const IdsAreBehindShowIds: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.queryByTestId('drafts-review-ids')).not.toBeInTheDocument();
    await userEvent.click(canvas.getByRole('button', { name: 'Show ids' }));
    await expect(canvas.getByTestId('drafts-review-ids')).toHaveTextContent('Section 1.1');
    await expect(canvas.getByTestId('drafts-review-ids')).toHaveTextContent('section-writer@1');
    await expect(canvas.getAllByText(CAPABILITY_FACT).length).toBeGreaterThan(0);
    await expect(canvas.getByText(ACTOR_FACT)).toBeVisible();
    await userEvent.click(canvas.getByRole('button', { name: 'Hide ids' }));
    await expect(canvas.queryByText(ACTOR_FACT)).not.toBeInTheDocument();
  },
};

// AC-2004: a reviewed section opens read-only and says what was decided.
export const ReviewedSectionIsReadOnly: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('button', { name: /Actors and roles/ }));
    const card = within(canvas.getByRole('article', { name: 'Actors and roles' }));
    await expect(card.getByText('Ready')).toBeVisible();
    await expect(card.getByTestId('drafts-review-decided')).toHaveTextContent('You accepted this draft.');
    await expect(card.queryByRole('button', { name: 'Accept' })).not.toBeInTheDocument();
  },
};

// AC-2004: with every draft reviewed, Export is the one main action.
export const ExportWhenEveryDraftIsReviewed: Story = {
  args: { document: sectionDocumentFixture([ELIGIBLE_DRAFT, RETURNED_DRAFT]) },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText('2 of 2 drafts reviewed')).toBeVisible();
    await expect(canvas.getByRole('heading', { name: 'Every draft is reviewed.' })).toBeVisible();
    await expect(canvas.queryByRole('button', { name: 'Review next draft' })).not.toBeInTheDocument();
    await expect(canvas.getAllByText('Returned to the agent')).toHaveLength(2);
    await userEvent.click(canvas.getByRole('button', { name: 'Export the documents' }));
    await expect(args.onExport).toHaveBeenCalledTimes(1);
  },
};

// AC-2004: an accepted draft the code has moved past is never "Ready".
export const OutOfDateDraftNeedsANewOne: Story = {
  args: { document: sectionDocumentFixture([STALE_DRAFT]) },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const card = within(canvas.getByRole('article', { name: 'Capabilities' }));
    await expect(card.getByText('Needs a new draft')).toBeVisible();
    await expect(canvas.queryByText('Ready')).not.toBeInTheDocument();
    await expect(card.getByTestId('drafts-review-decided')).toHaveTextContent(/The code changed since then/);
    // The subject id is an id: hidden until asked for.
    await expect(card.getByText('About one part of the system.')).toBeVisible();
    await expect(card.queryByText(new RegExp(SUBJECT_SCOPE))).not.toBeInTheDocument();
  },
};

// AC-2004: without the core no decision can be sent, and the card says so.
export const CoreUnavailableDisablesReview: Story = {
  args: { canReview: false },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole('button', { name: 'Accept' })).toBeDisabled();
    await expect(canvas.getByRole('button', { name: 'Reject' })).toBeDisabled();
    await expect(canvas.getByText('Connect to the core to review.')).toBeVisible();
  },
};

// AC-2004: when the host leaves older drafts out of its view, the screen
// never says every draft is reviewed and the lead does not export.
export const OlderDraftsLeftOutNeverSaysDone: Story = {
  args: { document: { ...sectionDocumentFixture([ELIGIBLE_DRAFT]), drafts_truncated: true } },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText('1 of 1 newest drafts reviewed')).toBeVisible();
    await expect(
      canvas.getByRole('heading', { name: 'The drafts shown here are reviewed. Older ones are not listed.' }),
    ).toBeVisible();
    await expect(canvas.queryByText('Every draft is reviewed.')).not.toBeInTheDocument();
    await expect(canvas.getByRole('button', { name: 'Export the documents' })).toBeDisabled();
    await expect(canvas.queryByRole('button', { name: 'Review next draft' })).not.toBeInTheDocument();
    await expect(canvas.getByText(/More drafts are stored than are shown here/)).toBeVisible();
    await expect(args.onExport).not.toHaveBeenCalled();
  },
};

export const NothingDraftedYet: Story = {
  args: { document: sectionDocumentFixture([]) },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText('0 of 0 drafts reviewed')).toBeVisible();
    await expect(canvas.getByRole('heading', { name: 'No section has a draft yet.' })).toBeVisible();
    await expect(canvas.queryByRole('navigation', { name: 'Drafted sections' })).not.toBeInTheDocument();
    await expect(canvas.queryByRole('button', { name: 'Show ids' })).not.toBeInTheDocument();
  },
};
