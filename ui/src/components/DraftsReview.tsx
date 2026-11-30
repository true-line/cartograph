import { useState } from 'react';
import type { CuratedRead } from '../store';
import { SECTION_STATUS_LABEL, draftsReviewQueue } from '../draftsReview';
import { curatedDraftStates, scopeLabel, SYSTEM_SCOPE } from '../sectionDocument';
import type { DraftDecision, SectionDocument, StoredSectionDraft } from '../sectionDocument';
import { TierBadge } from './TierBadge';

export interface DraftsReviewProps {
  /** The host's document view; `null` when it has not been read. */
  document: SectionDocument | null;
  /** The curated read on screen: the only source of an accepted draft's
   *  state. */
  curated: CuratedRead | null;
  busy?: boolean;
  /** Whether the core is reachable, so a review can be sent. */
  canReview: boolean;
  onReview: (draft: StoredSectionDraft, decision: DraftDecision, note: string | null) => void;
  /** Export the documents; absent when nothing can be exported. */
  onExport?: () => void;
}

const DECISION_SENTENCE: Record<DraftDecision, string> = {
  accepted: 'You accepted this draft.',
  rejected: 'You rejected this draft. No document prints it.',
  returned: 'You returned this draft to the agent. No document prints it.',
};

/** The Drafts screen's lead (AC-2004): how many drafts are reviewed, one
 *  main action, the drafted sections with what each needs, and one draft to
 *  read and decide. A draft is decided as a whole, as the host stores it.
 *  Accepting never raises its tier (R-INT-2, R-INT-3), and the card says so.
 *  Ids stay out of the way until asked for. */
export function DraftsReview({ document, curated, busy = false, canReview, onReview, onExport }: DraftsReviewProps) {
  const [openId, setOpenId] = useState<string | null>(null);
  const [showIds, setShowIds] = useState(false);
  const queue = draftsReviewQueue(document, curatedDraftStates(curated));
  const drafts = queue.sections.flatMap((item) => item.section.drafts);
  const opened = drafts.find((draft) => draft.draft_id === openId);
  const current = opened ?? queue.waiting[0] ?? queue.sections[0]?.shown ?? null;
  const currentSection = current
    ? queue.sections.find((item) => item.section.drafts.includes(current)) ?? null
    : null;
  const left = queue.waiting.length;
  // The host's view can leave older drafts out; then nothing here can say
  // every draft is reviewed.
  const done = left === 0 && !queue.truncated;

  const reviewNext = () => {
    if (left === 0) return;
    const at = current ? queue.waiting.findIndex((draft) => draft.draft_id === current.draft_id) : -1;
    setOpenId(queue.waiting[(at + 1) % left].draft_id);
  };

  const sentence = queue.total === 0
    ? 'No section has a draft yet.'
    : done
      ? 'Every draft is reviewed.'
      : left === 0
        ? 'The drafts shown here are reviewed. Older ones are not listed.'
        : 'Review the drafted sections before you export.';

  return (
    <div className="drafts-review" data-testid="drafts-review">
      <div className="drafts-review-progress">
        <span>{queue.reviewed} of {queue.total} {queue.truncated ? 'newest drafts' : 'drafts'} reviewed</span>
        <progress max={Math.max(queue.total, 1)} value={queue.reviewed} aria-label="Drafts reviewed" />
        {queue.sections.length > 0 && (
          <button
            type="button"
            className="drafts-review-ids"
            aria-pressed={showIds}
            onClick={() => setShowIds((shown) => !shown)}
          >
            {showIds ? 'Hide ids' : 'Show ids'}
          </button>
        )}
      </div>
      <h3 className="drafts-review-title">{sentence}</h3>
      {queue.total === 0 && (
        <p className="muted drafts-review-note">
          An agent drafts the prose sections from the recovered facts. Ask for a draft under
          &quot;Show details&quot;. The documents compiled from facts alone are there too.
        </p>
      )}
      <div className="drafts-review-main">
        <button
          type="button"
          className={done ? undefined : 'secondary-button'}
          disabled={!done || !onExport || busy}
          onClick={onExport}
        >
          Export the documents
        </button>
        {left > 0 && !(left === 1 && current?.review_decision === null) && (
          <button type="button" onClick={reviewNext}>
            Review next draft
          </button>
        )}
      </div>
      <p className="muted drafts-review-note">
        {done
          ? 'Exports what was recovered, with every accepted draft marked as written by an agent.'
          : left === 0
            ? 'More drafts are stored than are shown here, so this screen cannot say every draft is reviewed. The full export is under "Show details".'
            : `Available when every draft is reviewed. ${left} ${left === 1 ? 'draft is' : 'drafts are'} waiting.`}
      </p>

      {queue.sections.length > 0 && current && currentSection && (
        <div className="drafts-review-layout">
          <nav className="drafts-review-sections" aria-label="Drafted sections">
            <p className="drafts-review-sections-title">
              <span>Sections</span>
              <span>{queue.sections.length} drafted{queue.notDrafted > 0 ? ` · ${queue.notDrafted} not yet` : ''}</span>
            </p>
            {queue.sections.map((item) => (
              <button
                key={item.section.number}
                type="button"
                className={item === currentSection ? 'active' : ''}
                aria-current={item === currentSection ? 'true' : undefined}
                onClick={() => setOpenId(item.shown.draft_id)}
              >
                <span className="drafts-review-section-name">{item.section.title}</span>
                <span className={`drafts-review-status status-${item.status}`}>
                  {SECTION_STATUS_LABEL[item.status]}
                </span>
              </button>
            ))}
          </nav>

          <article className="drafts-review-card" aria-labelledby="drafts-review-current">
            <p className={`drafts-review-pill status-${currentSection.status}`}>
              {SECTION_STATUS_LABEL[currentSection.status]}
            </p>
            <h4 id="drafts-review-current">{currentSection.section.title}</h4>
            {current.draft.address.scope !== SYSTEM_SCOPE && (
              <p className="muted drafts-review-note">
                About one part of the system.{showIds && <> {scopeLabel(current.draft.address.scope)}.</>}
              </p>
            )}
            {/* R-INT-2: an agent's draft is a guess whoever accepts it. */}
            <p className="drafts-review-tier">
              <TierBadge tier="InferredWeak" producer="Agentic" /> Written by an agent from the recovered
              facts. Accepting it puts it in the documents, still marked as a guess.
            </p>
            <ol className="drafts-review-claims">
              {current.draft.claims.map((claim, index) => (
                <li key={index}>
                  {claim.statement}
                  {showIds && (
                    <span className="drafts-review-claim-ids">
                      {' '}Cites {claim.citations.map((id) => <code key={id}>{id}</code>)}
                    </span>
                  )}
                </li>
              ))}
            </ol>
            {showIds && (
              <p className="muted drafts-review-note" data-testid="drafts-review-ids">
                Section {currentSection.section.number} · draft <code>{current.draft_id.slice(0, 12)}</code> ·{' '}
                <code>{current.origin.role}</code>
              </p>
            )}
            {current.review_decision === null ? (
              <div className="drafts-review-actions">
                <button
                  type="button"
                  disabled={busy || !canReview}
                  onClick={() => onReview(current, 'accepted', null)}
                >
                  Accept
                </button>
                {/* The host refuses to return a draft that replaces another;
                    such a draft is accepted or rejected. */}
                <button
                  type="button"
                  className="secondary-button"
                  disabled={busy || !canReview}
                  onClick={() => onReview(current, current.replaces === null ? 'returned' : 'rejected', null)}
                >
                  {current.replaces === null ? 'Return to agent' : 'Reject'}
                </button>
                {!canReview && <span className="muted">Connect to the core to review.</span>}
              </div>
            ) : (
              <p className="drafts-review-decided" data-testid="drafts-review-decided">
                {DECISION_SENTENCE[current.review_decision]}
                {currentSection.status === 'redraft' && current.review_decision === 'accepted' &&
                  ' The code changed since then, so it needs a new draft. Ask for one under "Show details".'}
              </p>
            )}
          </article>
        </div>
      )}
    </div>
  );
}
