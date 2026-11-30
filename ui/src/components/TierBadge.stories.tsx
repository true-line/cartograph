import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, within } from 'storybook/test';
import { writeShowTierCodes } from '../tierLabels';
import { TierBadge } from './TierBadge';

const meta = {
  title: 'Atlas/TierBadge',
  component: TierBadge,
} satisfies Meta<typeof TierBadge>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Confirmed: Story = { args: { tier: 'Confirmed' } };
export const InferredStrong: Story = { args: { tier: 'InferredStrong' } };
export const InferredWeak: Story = { args: { tier: 'InferredWeak' } };
export const Gap: Story = { args: { tier: 'Gap' } };

// AC-0244: the producing method is a separate label beside the tier.
export const RuleDerivedSemantic: Story = {
  args: { tier: 'InferredWeak', provenance: { method: { kind: 'rule', rule: 'projection.api-catalog', version: '1' } } },
};
export const ModelAfterAcceptance: Story = {
  args: { tier: 'InferredWeak', provenance: { method: { kind: 'model', model: 'local-llm' } } },
};
export const LegacyUnrecorded: Story = { args: { tier: 'Confirmed', provenance: {} } };

// AC-2000: plain words lead; the exact tier code is the small suffix.
export const PlainLabelsCarryTheirCode: Story = {
  args: { tier: 'Confirmed' },
  render: () => (
    <ul aria-label="Tiers">
      <li><TierBadge tier="Confirmed" producer="Deterministic" /></li>
      <li><TierBadge tier="Confirmed" producer="Dynamic" /></li>
      <li><TierBadge tier="Confirmed" /></li>
      <li><TierBadge tier="InferredStrong" producer="Semantic" /></li>
      <li><TierBadge tier="InferredWeak" producer="Agentic" /></li>
      <li><TierBadge tier="InferredStrong" producer="Deterministic" /></li>
      <li><TierBadge tier="Gap" producer="Deterministic" /></li>
    </ul>
  ),
  play: async ({ canvasElement }) => {
    writeShowTierCodes(true);
    const items = within(canvasElement).getAllByRole('listitem');
    const expected = [
      ['Confirmed in code', 'T0', 'tier-confirmed'],
      ['Seen running', 'T1', 'tier-confirmed'],
      ['Confirmed', 'T0/T1', 'tier-confirmed'],
      ['Likely', 'T2', 'tier-inferredstrong'],
      ['Guess', 'T3', 'tier-inferredweak'],
      // An inferred fact is never named as confirmed, whatever produced it (R-INT-2).
      ['Likely', 'T0', 'tier-inferredstrong'],
      ['Missing link', 'GAP', 'tier-gap'],
    ];
    await expect(items).toHaveLength(expected.length);
    for (const [index, [label, code, className]] of expected.entries()) {
      const badge = within(items[index]).getByText(label);
      await expect(badge).toHaveClass('tier-badge', className);
      await expect(within(badge).getByText(code)).toHaveClass('tier-badge-code');
      await expect(badge).toHaveAccessibleName(`${label}, tier ${code}`);
    }
  },
};

// AC-2000: with "Show tier codes" off the suffix goes; the code stays in the
// tooltip and the accessible name, so the tier is never hidden.
export const CodesCanBeHidden: Story = {
  args: { tier: 'InferredWeak', producer: 'Agentic' },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    try {
      writeShowTierCodes(false);
      const badge = await canvas.findByText('Guess');
      await expect(badge).toHaveTextContent(/^Guess$/);
      await expect(badge).toHaveAttribute('title', 'Guess · T3');
      await expect(badge).toHaveAccessibleName('Guess, tier T3');
    } finally {
      writeShowTierCodes(true);
    }
    await expect(await canvas.findByText('T3')).toHaveClass('tier-badge-code');
  },
};
