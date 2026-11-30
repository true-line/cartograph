import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fn, userEvent, within } from 'storybook/test';
import { NavRail } from './NavRail';
import { SAVED_RESULT_NOTICE_LIMIT } from '../savedResultNoticeStore';

const meta = {
  title: 'Shell/NavRail',
  component: NavRail,
  args: {
    active: 'workspace',
    onNavigate: fn(),
    onOpenPalette: fn(),
  },
} satisfies Meta<typeof NavRail>;

export default meta;
type Story = StoryObj<typeof meta>;

// AC-2001: five named steps, then the palette launcher and Settings.
export const AllSurfaces: Story = {
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    const names = within(canvas.getByRole('navigation', { name: 'Primary surfaces' }))
      .getAllByRole('button')
      .map((button) => button.getAttribute('aria-label') ?? button.textContent);
    await expect(names).toEqual(['Home', 'Fix links', 'Drafts', 'Explore', 'Ask', 'Command palette', 'Settings']);
    // Each destination shows its name as text, not only as a tooltip.
    for (const label of ['Home', 'Fix links', 'Drafts', 'Explore', 'Ask', 'Settings']) {
      const button = canvas.getByRole('button', { name: label });
      await expect(within(button).getByText(label)).toBeVisible();
      const bounds = within(button).getByText(label).getBoundingClientRect();
      const parent = button.getBoundingClientRect();
      expect(bounds.left).toBeGreaterThanOrEqual(parent.left);
      expect(bounds.right).toBeLessThanOrEqual(parent.right);
    }
    await expect(canvas.getByRole('button', { name: 'Ask' })).not.toHaveAttribute('aria-describedby');
    await expect(canvasElement.querySelector('.nav-saved-result-badge')).toBeNull();
    // The active destination is exposed as the current page.
    await expect(canvas.getByRole('button', { name: 'Home' })).toHaveAttribute('aria-current', 'page');

    const opens: Array<[string, string]> = [
      ['Home', 'workspace'],
      ['Fix links', 'gaps'],
      ['Drafts', 'spec'],
      ['Explore', 'atlas'],
      ['Ask', 'agent-chats'],
      ['Settings', 'settings'],
    ];
    for (const [label, view] of opens) {
      await userEvent.click(canvas.getByRole('button', { name: label }));
      await expect(args.onNavigate).toHaveBeenLastCalledWith(view);
    }
    await userEvent.click(canvas.getByRole('button', { name: 'Command palette' }));
    await expect(args.onOpenPalette).toHaveBeenCalled();
  },
};

// AC-2001: Settings sits at the bottom of the rail, apart from the path.
export const SettingsSitsAtTheBottom: Story = {
  decorators: [(Story) => <div style={{ height: 600 }}><Story /></div>],
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const ask = canvas.getByRole('button', { name: 'Ask' }).getBoundingClientRect();
    const settings = canvas.getByRole('button', { name: 'Settings' }).getBoundingClientRect();
    const rail = canvas.getByRole('navigation', { name: 'Primary surfaces' }).getBoundingClientRect();
    expect(settings.top - ask.bottom).toBeGreaterThan(60);
    expect(rail.bottom - settings.bottom).toBeLessThan(24);
  },
};

export const AtlasActive: Story = {
  args: { active: 'atlas' },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole('button', { name: 'Explore' })).toHaveAttribute('aria-current', 'page');
    await expect(canvas.getByRole('button', { name: 'Home' })).not.toHaveAttribute('aria-current');
  },
};

// AC-0412: known counts and uncertainty are descriptions, never a renamed destination.
export const KnownUnreadSavedResults: Story = {
  args: { active: 'agent-chats', knownUnreadSavedResults: SAVED_RESULT_NOTICE_LIMIT, unreadChecksIncomplete: false },
  play: async ({ canvasElement, args }) => {
    const button = within(canvasElement).getByRole('button', { name: 'Ask' });
    const badge = button.querySelector<HTMLElement>('.nav-saved-result-badge')!;
    const count = args.knownUnreadSavedResults ?? 0;
    await expect(badge.textContent).toBe(`${count || ''}${args.unreadChecksIncomplete ? '?' : ''}`);
    await expect(button).toHaveAccessibleDescription(`Known unread saved results: ${count}.${args.unreadChecksIncomplete ? ' Some saved-result checks are incomplete.' : ''}`);
    await expect(button).toHaveAttribute('aria-current', 'page');
    await expect(badge).toBeVisible();
    const bounds = badge.getBoundingClientRect(); const parent = button.getBoundingClientRect();
    expect(bounds.width).toBeGreaterThan(0); expect(bounds.height).toBeGreaterThan(0);
    expect(bounds.left).toBeGreaterThanOrEqual(parent.left); expect(bounds.right).toBeLessThanOrEqual(parent.right);
    expect(bounds.top).toBeGreaterThanOrEqual(parent.top); expect(bounds.bottom).toBeLessThanOrEqual(parent.bottom);
    await userEvent.click(button); await expect(args.onNavigate).toHaveBeenCalledWith('agent-chats');
  },
};
export const IncompleteKnownUnreadResults: Story = {
  ...KnownUnreadSavedResults, args: { active: 'agent-chats', knownUnreadSavedResults: SAVED_RESULT_NOTICE_LIMIT, unreadChecksIncomplete: true },
};
export const IncompleteWithoutKnownUnreadResults: Story = {
  ...KnownUnreadSavedResults, args: { active: 'agent-chats', knownUnreadSavedResults: 0, unreadChecksIncomplete: true },
};
