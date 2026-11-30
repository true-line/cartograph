import type { ReactNode } from 'react';
import { CoverageInventory, RecordedCoverageInventory } from './CoverageInventory';
import type { RestoredCoverage } from '../coverage';
import { HelpTip } from './HelpTip';
import { IngestSummaryDetails } from './IngestSummaryDetails';
import { createRepositoryLabeler, systemDisplayName } from '../repositoryLabels';
import { homeStatus, type HomeAction } from '../workspaceNext';
import { TierBadge } from './TierBadge';
import type {
  FindingsSummary,
  IngestSummary,
  SpecBundle,
  SystemRepo,
  TierDistribution,
} from '../store';

export interface WorkspaceSurfaceProps {
  summary: IngestSummary | null;
  /** Every registered source's name (#2471), so a coverage inventory of a
   *  source with no recovered facts still reads by name. */
  registeredSources?: readonly { repo_key: string; display_name: string }[];
  /** The first read of the persisted system is still running (#2469): say
   *  so rather than claim there is no system. */
  loading?: boolean;
  /** Inventories recorded by earlier ingests (AC-0700), shown when this
   *  session has no ingest summary of its own. */
  recordedCoverage?: RestoredCoverage[];
  /** Why the recorded inventories could not be read. */
  recordedCoverageError?: string | null;
  findings: FindingsSummary | null;
  distribution: TierDistribution;
  bundle: SpecBundle | null;
  /** Repos currently in the graph, with operational labels from the host. */
  systemContents?: SystemRepo[];
  onReingest: () => void;
  onTriageGaps: () => void;
  onProvenance: () => void;
  /** Open an artifact in the Spec Workbench. */
  onOpenArtifact: () => void;
  onInvestigate?: () => void;
  /** Agent suggestions with no decision yet in the loaded page; null when
   *  that is not known (AC-2002). */
  awaitingReview?: number | null;
  /** Open the place suggestions are reviewed. Defaults to `onTriageGaps`. */
  onReview?: () => void;
  /** Start "Show details" open. It always starts open with no system, where
   *  the details hold the way back to a parked project. */
  detailsOpen?: boolean;
  /** More detail cards, shown at the end of "Show details". */
  children?: ReactNode;
}

/** The landing's artifact cards (handoff §Workspace): matched to the spec
 *  bundle by file name so a missing artifact is visibly not generated. */
const ARTIFACT_CARDS: { file: string; title: string; icon: string }[] = [
  { file: 'user_stories.md', title: 'user_stories.md', icon: 'description' },
  { file: 'rule-evidence.md', title: 'Source rule evidence', icon: 'rule' },
  { file: 'flow_dossiers.md', title: 'Flow dossiers', icon: 'account_tree' },
  { file: 'US-TM.md', title: 'US-TM.md', icon: 'table_chart' },
  { file: 'topology.md', title: 'Topology / resource map', icon: 'map' },
  { file: 'test_arrangements.md', title: 'Test arrangements', icon: 'science' },
  { file: 'gap_register.md', title: 'Gap register', icon: 'report' },
  { file: 'adrs.md', title: 'ADR set + drift', icon: 'gavel' },
];

function percent(part: number, total: number): string {
  return total === 0 ? '0%' : `${Math.round((part / total) * 100)}%`;
}

/** Authority on the recovery axis: any open finding (gap, unsupported, or
 *  no-evidence) means the recovery did not cover everything — partial;
 *  inferred facts without findings — inferred; only a fully Confirmed,
 *  finding-free graph is authoritative. Never conflated with generation. */
function recoveryAuthority(findings: FindingsSummary, distribution: TierDistribution): string {
  if (findings.open_findings > 0) return 'Recovery: partial';
  if (distribution.inferredStrong + distribution.inferredWeak > 0) return 'Recovery: inferred';
  return 'Recovery: authoritative';
}

/** Home (AC-2002): one status sentence, one main action and the short "Next
 *  up" path. The honest outcome of the recovery (tier overall, explicit
 *  findings tally, provenance health, artifact grid with independent
 *  generation/authority badges; handoff screenshot 01) sits behind "Show
 *  details". Every count comes from the same register summary and atlas
 *  projection the other surfaces read. */
export function WorkspaceSurface({
  summary,
  loading = false,
  registeredSources = [],
  recordedCoverage = [],
  recordedCoverageError = null,
  findings,
  distribution,
  bundle,
  systemContents,
  onReingest,
  onTriageGaps,
  onProvenance,
  onOpenArtifact,
  onInvestigate,
  awaitingReview = null,
  onReview,
  detailsOpen = false,
  children,
}: WorkspaceSurfaceProps) {
  const recovered = findings !== null && findings.graph_facts > 0;
  const home = homeStatus({ loading, recovered, missingLinks: findings?.gaps ?? 0, awaitingReview });
  const run: Record<HomeAction, () => void> = {
    connect: onReingest,
    'fix-links': onTriageGaps,
    review: onReview ?? onTriageGaps,
    export: onOpenArtifact,
  };
  // Registered sources name a source the graph holds no fact for, such as an
  // ingest that recovered nothing (#2471); graph membership is unchanged.
  const repoLabel = createRepositoryLabeler([
    ...(systemContents ?? []),
    ...registeredSources
      .filter(({ repo_key }) => !systemContents?.some(({ repo }) => repo === repo_key))
      .map(({ repo_key, display_name }) => ({ repo: repo_key, display_name })),
  ]);

  const systemName =
    (summary?.repo ? repoLabel(summary.repo) : null) ??
    (summary?.repos?.length ? `${summary.repos.length} repos as one system` : null) ??
    // After a relaunch there is no session summary: name the persisted system (#2469).
    systemDisplayName(systemContents ?? []) ??
    (recovered ? 'Ingested system' : loading ? 'Loading the recovered system…' : 'No system yet');
  // Manifest recoveries carry per-repo identities (`identity@sha12`) instead
  // of one top-level SHA — show those, never a false mutable-workdir label.
  const commit = summary?.repos?.length
    ? summary.repos.map((revision) => {
        const separator = revision.lastIndexOf('@');
        return separator < 0
          ? repoLabel(revision)
          : `${repoLabel(revision.slice(0, separator))}${revision.slice(separator)}`;
      }).join(' · ')
    : summary?.commit_sha
      ? `@ ${summary.commit_sha.slice(0, 7)}`
      : recovered && summary
        ? '@ workdir'
        : null;

  const outcomeTitle = !recovered
    ? 'No recovery yet'
    : findings.gaps > 0
      ? 'Partial recovery'
      : findings.open_findings > 0
        ? 'Recovery with open findings'
        : 'Full recovery';
  // The badge states the lowest confidence tier the recovered facts actually
  // carry (R-INT-2). Gaps are explicit unresolved markers, not inferred
  // assertions (R-INT-4) — partiality is already reported by the outcome
  // title and the findings tally, so a gapped but fully deterministic
  // recovery stays "Confirmed overall" (#245).
  const overallTier = !recovered
    ? null
    : distribution.inferredWeak > 0
      ? { label: 'Guess overall', className: 'tier-inferredweak' }
      : distribution.inferredStrong > 0
        ? { label: 'Likely overall', className: 'tier-inferredstrong' }
        : { label: 'Confirmed overall', className: 'tier-confirmed' };

  return (
    <section className="workspace-landing" aria-label="Workspace">
      <div className="home-hero" data-testid="home-hero">
        <p className="home-state">
          <span className={`home-dot${recovered ? ' ready' : ''}`} aria-hidden="true" />
          {recovered ? `${systemName} · ${home.state}` : home.state}
        </p>
        <h2 className="home-sentence">{home.sentence}</h2>
        {home.main && (
          <button type="button" className="home-main" onClick={run[home.main.action]}>
            {home.main.label}
          </button>
        )}
      </div>

      {home.steps.length > 0 && (
        <>
          <h3 className="home-next-title">Next up</h3>
          <ol className="home-steps" aria-label="Next up">
            {home.steps.map((step, index) => (
              <li key={step.action} className={`home-step ${step.state}`}>
                <span className="home-step-number" aria-hidden="true">
                  {step.state === 'done' ? (
                    <span className="material-symbols-outlined">check</span>
                  ) : (
                    index + 1
                  )}
                </span>
                <span className="home-step-label">{step.label}</span>
                {step.state === 'todo' && step.action === 'fix-links' && <TierBadge tier="Gap" />}
                {step.state === 'todo' && step.action === 'review' && <TierBadge tier="InferredWeak" producer="Agentic" />}
                {step.note && <span className="home-step-note">{step.note}</span>}
                <button
                  type="button"
                  className="home-step-link"
                  disabled={step.state === 'locked'}
                  aria-label={`${step.linkLabel}: ${step.label}`}
                  title={step.state === 'locked' ? 'Do steps 1 and 2 first. Drafts can still export with the missing links marked.' : undefined}
                  onClick={run[step.action]}
                >
                  {step.linkLabel}
                  <span className="material-symbols-outlined" aria-hidden="true">
                    arrow_forward
                  </span>
                </button>
              </li>
            ))}
          </ol>
        </>
      )}

      <details className="home-details" open={detailsOpen || (!recovered && !loading) || undefined}>
        <summary>
          <span className="home-details-title">Show details</span>
          {recovered && (
            <span className="home-details-summary">
              {distribution.total} facts · {percent(distribution.confirmed, distribution.total)} confirmed
            </span>
          )}
        </summary>
        <div className="home-details-body">
      <header className="workspace-title-row">
        <div className="workspace-title">
          <h3>{systemName}</h3>
          {commit && <code className="commit-chip">{commit}</code>}
        </div>
        {recovered && (
          <button type="button" onClick={onReingest}>
            <span className="material-symbols-outlined" aria-hidden="true">
              add
            </span>
            Re-ingest
          </button>
        )}
      </header>

      {summary?.coverage ? (
        <CoverageInventory coverage={summary.coverage} repoLabel={repoLabel} />
      ) : (
        <RecordedCoverageInventory restored={recordedCoverage} error={recordedCoverageError} repoLabel={repoLabel} />
      )}

      {summary && <IngestSummaryDetails summary={summary} repoLabel={repoLabel} />}

      {onInvestigate && <div className="workspace-investigation-entry">
        <div><h3>Investigate this system</h3><p className="muted">Ask the Domain analyst or Evidence auditor a scoped question. Inspect their tools, citations and limitations.</p></div>
        <button type="button" onClick={onInvestigate}>Open investigations</button>
      </div>}

      {systemContents && systemContents.length > 0 && (
        // #162: host labels identify every repo contributing facts to the system.
        <p className="system-contents" data-testid="system-contents">
          <span>
            System contents:{' '}
            {systemContents.map((entry, index) => (
              <span key={entry.repo}>
                {index > 0 ? ' · ' : ''}
                {`${repoLabel(entry.repo)} @ ${entry.commit.slice(0, 7)}`}
                {entry.graph_hash && (
                  // #1765: the graph content hash recorded by this
                  // registration's latest ingest at this revision.
                  <>
                    {' (graph '}
                    <code
                      data-testid="system-graph-hash"
                      title={`Graph content hash ${entry.graph_hash}`}
                    >
                      {entry.graph_hash.slice(0, 8)}
                    </code>
                    )
                  </>
                )}
              </span>
            ))}
          </span>
          <span className="muted">
            {' '}
            — new ingests merge into this system; Clear system starts over.
          </span>
        </p>
      )}

      <div className="outcome-card" data-testid="outcome-card">
        <span className="material-symbols-outlined outcome-icon" aria-hidden="true">
          insights
        </span>
        <div className="outcome-main">
          <h3>
            {outcomeTitle}
            {overallTier && (
              <span className={`tier-badge ${overallTier.className}`}>{overallTier.label}</span>
            )}
          </h3>
          {recovered ? (
            <p>
              A third party could re-specify the Confirmed core from the artifacts.{' '}
              <strong>{findings.open_findings} open findings</strong>
              <HelpTip topic="gap" /> — {findings.gaps} gaps
              {typeof findings.interpretation_backlog === 'number' &&
              findings.interpretation_backlog > 0
                ? ` (${findings.interpretation_backlog} of them an interpretation backlog, not extraction failures)`
                : ''}{' '}
              and {findings.unsupported} unsupported patterns (plus {findings.no_evidence}{' '}
              no-evidence) — are listed explicitly rather than guessed. Triage them to raise
              recovery authority.
            </p>
          ) : (
            <p className="muted">
              Connect a target to recover structure, flows, and a provenance-tagged spec —
              everything runs on-device.
            </p>
          )}
          {recovered && (
            <div className="outcome-actions">
              <button type="button" onClick={onTriageGaps}>
                Triage {findings.gaps} gaps
              </button>
              <button type="button" className="secondary-button" onClick={onProvenance}>
                Provenance &amp; eval
              </button>
            </div>
          )}
        </div>
      </div>

      {recovered && (
        <>
          <h3 className="settings-section-title">Provenance health</h3>
          <ul className="prov-health" data-testid="prov-health">
            <li className="prov-card confirmed">
              <span className="prov-name">Confirmed</span>
              <strong data-testid="count-confirmed">{distribution.confirmed}</strong>
              <span className="muted">
                {percent(distribution.confirmed, distribution.total)} of {distribution.total}{' '}
                facts
              </span>
            </li>
            <li className="prov-card inferred-strong">
              <span className="prov-name">Likely</span>
              <strong data-testid="count-inferred-strong">{distribution.inferredStrong}</strong>
              <span className="muted">
                {percent(distribution.inferredStrong, distribution.total)} of facts
              </span>
            </li>
            <li className="prov-card inferred-weak">
              <span className="prov-name">Guess</span>
              <strong data-testid="count-inferred-weak">{distribution.inferredWeak}</strong>
              <span className="muted">
                {percent(distribution.inferredWeak, distribution.total)} of facts
              </span>
            </li>
            <li className="prov-card gap">
              <span className="prov-name">Missing link</span>
              <strong data-testid="count-gap">{findings.gaps}</strong>
              <span className="muted">{findings.gaps} in register</span>
            </li>
            <li className="prov-card unsupported">
              <span className="prov-name">Unsupported</span>
              <strong data-testid="count-unsupported">{findings.unsupported}</strong>
              <span className="muted">register finding</span>
            </li>
          </ul>
          <p className="muted prov-note">
            Coverage cards are a summary — the full tier distribution, extractor coverage, and
            eval health live in Provenance &amp; Eval.
          </p>

          <h3 className="settings-section-title">
            Artifacts
            <HelpTip topic="authority" />
          </h3>
          <ul className="artifact-grid">
            {ARTIFACT_CARDS.map((card) => {
              const generated = bundle?.artifacts.some(
                (artifact) => artifact.file_name === card.file,
              );
              const isRegister = card.file === 'gap_register.md';
              const isRuleEvidence = card.file === 'rule-evidence.md';
              return (
                <li key={card.file}>
                  <button type="button" className="artifact-card" onClick={onOpenArtifact}>
                    <span className="material-symbols-outlined" aria-hidden="true">
                      {card.icon}
                    </span>
                    <span className="artifact-title">{card.title}</span>
                    <span className="artifact-badges">
                      {isRegister ? (
                        // The register is a live worklist: exactly one
                        // completion-style badge, never two axes.
                        <span className="artifact-badge findings">
                          {findings.open_findings} open findings
                        </span>
                      ) : generated ? (
                        <>
                          <span className="artifact-badge generated">Artifact generated</span>
                          <span className="artifact-badge authority">
                            {isRuleEvidence
                              ? 'Interpretation: incomplete'
                              : recoveryAuthority(findings, distribution)}
                          </span>
                        </>
                      ) : (
                        <span className="artifact-badge missing">Not generated</span>
                      )}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </>
      )}
          {children}
        </div>
      </details>
    </section>
  );
}
