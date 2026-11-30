import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fn, userEvent, within } from 'storybook/test';
import { ExploreTabs } from './ExploreTabs';

// AC-2005: Atlas, Flows, Provenance & Eval and Jobs are the Map, Flows,
// Sources and Activity tabs of Explore.
const meta = {
  title: 'Shell/ExploreTabs',
  component: ExploreTabs,
  args: { active: 'atlas', onNavigate: fn(), missingLinks: 3, onFixLinks: fn() },
} satisfies Meta<typeof ExploreTabs>;
export default meta;
type Story = StoryObj<typeof meta>;

export const MapTab: Story = {
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await expect(
      canvas.getByRole('heading', { name: 'See how your screens, APIs, and storage connect.' }),
    ).toBeVisible();
    const tabs = within(canvas.getByRole('navigation', { name: 'Explore' }));
    await expect(tabs.getAllByRole('button').map((button) => button.textContent)).toEqual([
      'Map', 'Flows', 'Sources', 'Activity',
    ]);
    await expect(tabs.getByRole('button', { name: 'Map' })).toHaveAttribute('aria-current', 'page');
    // The key names each line by how sure it is, in the plain words.
    const key = within(canvas.getByRole('list', { name: 'What the lines mean' }));
    await expect(key.getAllByRole('listitem').map((item) => item.textContent?.trim())).toEqual([
      'solid = confirmed', 'dotted = likely', 'dashed = guess', 'red = missing link', 'thick = links to a closed group',
    ]);
    const opens: Array<[string, string]> = [['Flows', 'flows'], ['Sources', 'prov'], ['Activity', 'jobs'], ['Map', 'atlas']];
    for (const [label, view] of opens) {
      await userEvent.click(tabs.getByRole('button', { name: label }));
      await expect(args.onNavigate).toHaveBeenLastCalledWith(view);
    }
    await userEvent.click(canvas.getByRole('button', { name: 'Fix 3 missing links' }));
    await expect(args.onFixLinks).toHaveBeenCalledTimes(1);
  },
};

// AC-2005: each tab says what it is for; only the Map has the line key.
export const SourcesTab: Story = {
  args: { active: 'prov', missingLinks: 0 },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole('heading', { name: 'See where each fact came from.' })).toBeVisible();
    await expect(canvas.getByRole('button', { name: 'Sources' })).toHaveAttribute('aria-current', 'page');
    await expect(canvas.queryByRole('list', { name: 'What the lines mean' })).not.toBeInTheDocument();
    // No missing links, no button.
    await expect(canvas.queryByRole('button', { name: /^Fix/ })).not.toBeInTheDocument();
  },
};

export const OneMissingLink: Story = {
  args: { active: 'flows', missingLinks: 1 },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole('heading', { name: 'Follow one request from start to finish.' })).toBeVisible();
    await expect(canvas.getByRole('button', { name: 'Fix 1 missing link' })).toBeVisible();
  },
};

// AC-2005: outside Explore there is no tab strip.
export const NotAnExploreView: Story = {
  args: { active: 'workspace' },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).queryByTestId('explore-head')).not.toBeInTheDocument();
  },
};
