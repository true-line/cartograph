import { describe, expect, it } from 'vitest';
import { draftsReviewQueue } from './draftsReview';
import { curatedDraftStates } from './sectionDocument';
import {
  ELIGIBLE_DRAFT, PENDING_DRAFT, RETURNED_DRAFT, STALE_DRAFT, SUCCESSOR_DRAFT, UNRESOLVABLE_DRAFT,
  UNRESOLVABLE_ROW, curatedReadWithDrafts, sectionDocumentFixture,
} from './sectionDocumentFixtures';

// AC-2004: the queue is the host's drafts and reviews, read in order.
describe('drafts review queue', () => {
  const states = curatedDraftStates(curatedReadWithDrafts());

  it('counts reviewed drafts and lists the waiting ones in section order', () => {
    const queue = draftsReviewQueue(sectionDocumentFixture(), states);
    expect(queue.total).toBe(5);
    expect(queue.reviewed).toBe(3);
    expect(queue.waiting.map((draft) => draft.draft_id)).toEqual([SUCCESSOR_DRAFT.draft_id, PENDING_DRAFT.draft_id]);
    // 1.4 and 1.5 may be drafted and have nothing stored.
    expect(queue.notDrafted).toBe(2);
  });

  it('labels each drafted section by what it needs', () => {
    const queue = draftsReviewQueue(sectionDocumentFixture(), states);
    expect(queue.sections.map((item) => [item.section.number, item.status])).toEqual([
      ['1.1', 'review'],
      ['1.2', 'ready'],
      ['1.3', 'review'],
    ]);
    expect(queue.sections[0].shown).toBe(SUCCESSOR_DRAFT);
    expect(queue.sections[1].shown).toBe(ELIGIBLE_DRAFT);
  });

  it('never calls a section ready when its accepted draft is out of date', () => {
    const stale = draftsReviewQueue(sectionDocumentFixture([STALE_DRAFT]), states);
    expect(stale.sections.map((item) => item.status)).toEqual(['redraft']);
    const gone = draftsReviewQueue(
      sectionDocumentFixture([UNRESOLVABLE_DRAFT]),
      curatedDraftStates(curatedReadWithDrafts([UNRESOLVABLE_ROW])),
    );
    expect(gone.sections.map((item) => item.status)).toEqual(['redraft']);
  });

  it('says a section with only returned drafts is back with the agent', () => {
    const queue = draftsReviewQueue(sectionDocumentFixture([RETURNED_DRAFT]), states);
    expect(queue.sections.map((item) => item.status)).toEqual(['returned']);
    expect(queue.waiting).toEqual([]);
    expect(queue.reviewed).toBe(1);
  });

  it('carries the host saying older drafts are left out', () => {
    const document = { ...sectionDocumentFixture([ELIGIBLE_DRAFT]), drafts_truncated: true };
    expect(draftsReviewQueue(document, states).truncated).toBe(true);
    expect(draftsReviewQueue(sectionDocumentFixture(), states).truncated).toBe(false);
  });

  it('is empty without a document', () => {
    expect(draftsReviewQueue(null, states)).toEqual({ sections: [], waiting: [], total: 0, reviewed: 0, notDrafted: 0, truncated: false });
  });
});
