// The Drafts screen's review queue (AC-2004): which drafted sections wait for
// a person, in the document's own order. Every review and state is the
// host's; nothing here decides one.
import type { CuratedDraftRow, DocumentSection, SectionDocument, StoredSectionDraft } from './sectionDocument';

export type SectionReviewStatus = 'review' | 'redraft' | 'ready' | 'returned';

export const SECTION_STATUS_LABEL: Record<SectionReviewStatus, string> = {
  review: 'Needs your review',
  redraft: 'Needs a new draft',
  ready: 'Ready',
  returned: 'Returned to the agent',
};

export interface ReviewSection {
  section: DocumentSection;
  status: SectionReviewStatus;
  /** Drafts with no decision yet, in stored order. */
  waiting: StoredSectionDraft[];
  /** The draft shown when the section is opened: the first waiting one,
   *  else the newest accepted one, else the newest stored. */
  shown: StoredSectionDraft;
}

export interface DraftsReviewQueue {
  /** Sections that have at least one stored draft. */
  sections: ReviewSection[];
  /** Every draft with no decision yet, section by section. */
  waiting: StoredSectionDraft[];
  total: number;
  reviewed: number;
  /** Sections an agent may draft that have no draft stored. */
  notDrafted: number;
  /** The host left older drafts out of its view, so the counts above are
   *  of the drafts shown and say nothing about the rest. */
  truncated: boolean;
}

const NEEDS_REDRAFT = new Set<CuratedDraftRow['state']>(['stale', 'unresolvable', 'conflicted']);

function newest(drafts: StoredSectionDraft[]): StoredSectionDraft {
  return drafts.reduce((latest, draft) => (draft.created_at > latest.created_at ? draft : latest));
}

/** A section is "Ready" only when it has an accepted draft and the curated
 *  read on screen does not say that draft is out of date. With no curated
 *  state the accepted draft still counts as ready: its state is shown, as
 *  not read, under the details. */
function sectionStatus(
  drafts: StoredSectionDraft[], waiting: StoredSectionDraft[], states: Map<string, CuratedDraftRow>,
): SectionReviewStatus {
  if (waiting.length > 0) return 'review';
  const accepted = drafts.filter((draft) => draft.review_decision === 'accepted');
  const current = accepted.filter((draft) => states.get(draft.draft_id)?.state !== 'superseded');
  if (current.some((draft) => NEEDS_REDRAFT.has(states.get(draft.draft_id)?.state ?? 'eligible'))) return 'redraft';
  return accepted.length > 0 ? 'ready' : 'returned';
}

export function draftsReviewQueue(
  document: SectionDocument | null, states: Map<string, CuratedDraftRow>,
): DraftsReviewQueue {
  const all = document?.sections ?? [];
  const sections: ReviewSection[] = all
    .filter((section) => section.drafts.length > 0)
    .map((section) => {
      const waiting = section.drafts.filter((draft) => draft.review_decision === null);
      const accepted = section.drafts.filter((draft) => draft.review_decision === 'accepted');
      return {
        section,
        status: sectionStatus(section.drafts, waiting, states),
        waiting,
        shown: waiting[0] ?? (accepted.length > 0 ? newest(accepted) : newest(section.drafts)),
      };
    });
  const drafts = sections.flatMap((item) => item.section.drafts);
  const waiting = sections.flatMap((item) => item.waiting);
  return {
    sections,
    waiting,
    total: drafts.length,
    reviewed: drafts.length - waiting.length,
    notDrafted: all.filter((section) => section.drafted && section.drafts.length === 0).length,
    truncated: document?.drafts_truncated ?? false,
  };
}
