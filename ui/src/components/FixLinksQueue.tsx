import { useState } from 'react';
import { isEscalatable, omissionLabel } from '../gapClasses';
import type { SpecAssertion, StagedProposal } from '../store';
import { TierBadge } from './TierBadge';

export interface FixLinksQueueProps {
  /** The missing links of the register, in its order. */
  gaps: SpecAssertion[];
  /** Agent suggestions the host has staged, as far as they are loaded. */
  proposals?: StagedProposal[];
  /** Open one link's full view: its evidence and the ways to get a
   *  suggestion. Anything that would leave the device asks there first. */
  onOpenGap: (gap: SpecAssertion) => void;
  /** Record a decision on a suggestion. Resolves false when the host refused. */
  onDecideProposal?: (proposal: StagedProposal, decision: 'accepted' | 'rejected') => Promise<boolean>;
  /** Open a suggestion's full review. */
  onOpenProposal?: (proposal: StagedProposal) => void;
  /** Edge labels the agent may currently suggest; null while not loaded. */
  allowedEdgeLabels?: string[] | null;
  /** False while `proposals` is not every staged suggestion: more pages
   *  exist, a read is running or the last one failed. A link is then never
   *  said to have no suggestion. */
  proposalsComplete?: boolean;
  /** Read the suggestions that are not loaded yet. */
  onLoadProposals?: () => void;
}

/** How many waiting links the "Up next" list names before it counts the rest. */
const UP_NEXT = 4;

function count(n: number, one: string, many: string): string {
  return `${n} ${n === 1 ? one : many}`;
}

/** `path` with its byte range, as the evidence records it. */
function evidenceLine(evidence: SpecAssertion['provenance']['evidence'][number]): string {
  return `${evidence.path} · bytes ${evidence.byte_start}–${evidence.byte_end}`;
}

/**
 * Fix links (AC-2003): the missing links one at a time. Each card says what
 * is missing, shows the agent's suggestion when one is staged, and offers
 * the few things a person can do: accept it, say it is not right, look for
 * a suggestion, or skip. A person never sets a tier here: the badge is the
 * suggestion's own recorded tier (R-INT-2, R-INT-3).
 */
export function FixLinksQueue({
  gaps,
  proposals = [],
  onOpenGap,
  onDecideProposal,
  onOpenProposal,
  allowedEdgeLabels = null,
  proposalsComplete = true,
  onLoadProposals,
}: FixLinksQueueProps) {
  const [skipped, setSkipped] = useState<ReadonlySet<string>>(new Set());
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // A link with an accepted suggestion has had its decision; it stays in the
  // register below and leaves the queue.
  const answered = new Set(
    proposals.filter((proposal) => proposal.review_decision === 'accepted').map((proposal) => proposal.gap_id),
  );
  const queue = gaps.filter((gap) => !answered.has(gap.subject_id));
  const waiting = queue.filter((gap) => !skipped.has(gap.id));
  const current = waiting[0] ?? null;

  if (queue.length === 0) {
    return (
      <div className="fix-links" data-testid="fix-links">
        <h2 className="fix-links-title">No missing links need you.</h2>
        <p className="muted">
          {gaps.length === 0
            ? 'The scanner traced every link it found.'
            : `${count(gaps.length, 'missing link has', 'missing links have')} an accepted suggestion. They stay listed in the details below.`}
        </p>
      </div>
    );
  }

  if (!current) {
    return (
      <div className="fix-links" data-testid="fix-links">
        <h2 className="fix-links-title">You have been through every missing link.</h2>
        <p className="muted">{count(skipped.size, 'link was', 'links were')} skipped and still need you.</p>
        <button type="button" onClick={() => setSkipped(new Set())}>
          Go through the skipped links
        </button>
      </div>
    );
  }

  const position = queue.length - waiting.length + 1;
  const suggestion =
    proposals.find((proposal) => proposal.gap_id === current.subject_id && proposal.review_decision === null) ?? null;
  // Only a Gap node has a resolution step to open; a gap that is an edge
  // opens its evidence instead.
  const canSuggest = current.id.startsWith('node:') && isEscalatable(current, allowedEdgeLabels);
  const reason = omissionLabel(current);
  const skip = () => {
    setError(null);
    setSkipped(new Set([...skipped, current.id]));
  };
  const decide = async (decision: 'accepted' | 'rejected') => {
    if (!suggestion || !onDecideProposal || busy) return;
    setBusy(true);
    setError(null);
    try {
      const recorded = await onDecideProposal(suggestion, decision);
      if (!recorded) setError('That decision was not recorded. Open the full review and try again.');
    } catch (e) {
      setError(String(e));
    } finally {
      setBusy(false);
    }
  };
  const upNext = waiting.slice(1);

  return (
    <div className="fix-links" data-testid="fix-links">
      <p className="fix-links-progress">
        <span className="fix-links-count">
          {position} of {queue.length}
        </span>
        Missing link queue
      </p>
      <h2 className="fix-links-title">
        Confirm {count(queue.length, 'link', 'links')} the scanner could not trace on its own.
      </h2>

      <article className="fix-links-card" aria-label={`Missing link ${position} of ${queue.length}`}>
        <TierBadge tier="Gap" />
        <h3 className="fix-links-question">{current.summary}</h3>
        {reason && <p className="muted fix-links-reason">Why it stopped: {reason}.</p>}

        {suggestion ? (
          <div className="fix-links-suggestion" data-testid="fix-links-suggestion">
            <header>
              <span className="material-symbols-outlined" aria-hidden="true">
                smart_toy
              </span>
              <strong>Agent&rsquo;s suggestion</strong>
              <TierBadge tier={suggestion.provenance.confidence_tier} producer={suggestion.provenance.tier} />
            </header>
            <p>{suggestion.annotation}</p>
            <p className="fix-links-relation">
              <code>{suggestion.source_id}</code> {suggestion.edge_label} <code>{suggestion.target_id}</code>
            </p>
            <div className="fix-links-actions">
              {onDecideProposal && (
                <>
                  <button type="button" disabled={busy} onClick={() => void decide('accepted')}>
                    Accept
                  </button>
                  <button type="button" className="secondary-button" disabled={busy} onClick={() => void decide('rejected')}>
                    Not right
                  </button>
                </>
              )}
              <button type="button" className="fix-links-skip" onClick={skip}>
                Skip
              </button>
              {onOpenProposal && (
                <button type="button" className="fix-links-more" onClick={() => onOpenProposal(suggestion)}>
                  Open full review
                </button>
              )}
            </div>
            <p className="muted fix-links-note">
              Accepting records your review. It stays a suggestion and is never shown as confirmed.
            </p>
          </div>
        ) : !proposalsComplete ? (
          // Not every staged suggestion is loaded, so this link may already
          // have one, or an accepted one: say so and offer to load them.
          <div className="fix-links-suggestion empty" data-testid="fix-links-suggestion">
            <p>Earlier suggestions are not all loaded, so this link may already have one.</p>
            <div className="fix-links-actions">
              {onLoadProposals && (
                <button type="button" onClick={onLoadProposals}>
                  Load earlier suggestions
                </button>
              )}
              <button type="button" className="fix-links-skip" onClick={skip}>
                Skip
              </button>
            </div>
          </div>
        ) : (
          <div className="fix-links-suggestion empty" data-testid="fix-links-suggestion">
            <p>
              {canSuggest
                ? 'No suggestion yet.'
                : 'An agent cannot suggest this one yet. You can still look at what was found.'}
            </p>
            <div className="fix-links-actions">
              <button type="button" onClick={() => onOpenGap(current)}>
                {canSuggest ? 'Find a suggestion' : 'Look at this link'}
              </button>
              <button type="button" className="fix-links-skip" onClick={skip}>
                Skip
              </button>
            </div>
            {canSuggest && (
              <p className="muted fix-links-note">
                Checks on this device first. Nothing is sent to a cloud AI until you see exactly what
                would be sent and approve it.
              </p>
            )}
          </div>
        )}
        {error && <p className="error-text" role="alert">{error}</p>}

        <details className="fix-links-evidence">
          <summary>
            Show evidence
            {current.provenance.evidence[0] && <code>{current.provenance.evidence[0].path}</code>}
          </summary>
          {current.provenance.evidence.length === 0 ? (
            <p className="muted">No source location was recorded for this link.</p>
          ) : (
            <ul>
              {current.provenance.evidence.map((evidence) => (
                <li key={`${evidence.repo}:${evidence.path}:${evidence.byte_start}`}>
                  <code>{evidenceLine(evidence)}</code>
                </li>
              ))}
            </ul>
          )}
          <button type="button" className="secondary-button" onClick={() => onOpenGap(current)}>
            Open this link
          </button>
        </details>
      </article>

      {(upNext.length > 0 || skipped.size > 0) && (
        <>
          <h3 className="fix-links-next-title">Up next in queue</h3>
          <ol className="fix-links-next" aria-label="Up next in queue">
            {upNext.slice(0, UP_NEXT).map((gap, index) => (
              <li key={gap.id}>
                <span className="fix-links-next-number" aria-hidden="true">
                  {position + index + 1}
                </span>
                <span className="fix-links-next-text">{gap.summary}</span>
                <span className="muted">Waiting</span>
              </li>
            ))}
            {upNext.length > UP_NEXT && (
              <li className="muted">and {upNext.length - UP_NEXT} more</li>
            )}
            {skipped.size > 0 && (
              <li className="muted">
                {count(skipped.size, 'link', 'links')} skipped, to come back to
              </li>
            )}
          </ol>
        </>
      )}
    </div>
  );
}
