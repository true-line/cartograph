import { describe, expect, it } from 'vitest';
import { homeStatus } from './workspaceNext';

// AC-2002: one sentence, one main action, and a path that agrees with both.
describe('home status', () => {
  it('offers to connect when nothing is mapped, and nothing while loading', () => {
    const empty = homeStatus({ loading: false, recovered: false, missingLinks: 0, awaitingReview: null });
    expect(empty.main).toEqual({ action: 'connect', label: 'Connect a target' });
    expect(empty.steps).toEqual([]);
    const loading = homeStatus({ loading: true, recovered: false, missingLinks: 0, awaitingReview: null });
    expect(loading.main).toBeNull();
    expect(loading.sentence).toBe('Loading your system…');
  });

  it('leads with missing links and locks export until the first two steps are done', () => {
    const status = homeStatus({ loading: false, recovered: true, missingLinks: 3, awaitingReview: 11 });
    expect(status.sentence).toBe('Your map is ready. 3 links need you before you export.');
    expect(status.main).toEqual({ action: 'fix-links', label: 'Fix 3 missing links' });
    expect(status.steps.map((step) => [step.label, step.state])).toEqual([
      ['Fix 3 missing links', 'todo'],
      ['Review 11 agent suggestions', 'todo'],
      ['Export the documents', 'locked'],
    ]);
    expect(status.steps[2].note).toBe('Unlocks after steps 1–2');
  });

  it('uses the singular for one', () => {
    const status = homeStatus({ loading: false, recovered: true, missingLinks: 1, awaitingReview: 1 });
    expect(status.sentence).toBe('Your map is ready. 1 link needs you before you export.');
    expect(status.steps[1].label).toBe('Review 1 agent suggestion');
  });

  it('moves to review when no link is missing', () => {
    const status = homeStatus({ loading: false, recovered: true, missingLinks: 0, awaitingReview: 2 });
    expect(status.main).toEqual({ action: 'review', label: 'Review 2 agent suggestions' });
    expect(status.steps.map((step) => step.state)).toEqual(['done', 'todo', 'locked']);
  });

  it('never calls the review step done while its count is unknown', () => {
    const status = homeStatus({ loading: false, recovered: true, missingLinks: 0, awaitingReview: null });
    expect(status.steps[1]).toMatchObject({ state: 'todo', note: 'Count not loaded yet' });
    expect(status.steps[2].state).toBe('locked');
    expect(status.main?.action).toBe('review');
  });

  it('offers export only when nothing is waiting', () => {
    const status = homeStatus({ loading: false, recovered: true, missingLinks: 0, awaitingReview: 0 });
    expect(status.state).toBe('Ready to export');
    expect(status.main).toEqual({ action: 'export', label: 'Export the documents' });
    expect(status.steps.map((step) => step.state)).toEqual(['done', 'done', 'todo']);
  });
});
