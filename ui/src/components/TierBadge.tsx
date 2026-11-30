import type { ProducingMethod, Tier } from '../store';
import { PLAIN_TIER_LABELS, plainTier, useShowTierCodes } from '../tierLabels';

/** Plain tier names (AC-2000), for text that is not a badge. */
export const TIER_LABELS: Record<Tier, string> = PLAIN_TIER_LABELS;

/** Short badge text for a producing method (AC-0244). */
export function methodBadge(method: ProducingMethod | undefined): string {
  switch (method?.kind) {
    case 'rule':
      return 'rule-derived';
    case 'model':
      return 'model';
    case 'human':
      return 'human';
    default:
      // "producer", not "method": beside an Endpoint, "method" reads as the HTTP verb (#1601).
      return 'producer not recorded';
  }
}

/** Full method text: `rule name@version`, `model id`, `human actor` or `not recorded`. */
export function methodLabel(method: ProducingMethod | undefined): string {
  switch (method?.kind) {
    case 'rule':
      return `rule ${method.rule}@${method.version}`;
    case 'model':
      return `model ${method.model}`;
    case 'human':
      return `human ${method.actor}`;
    default:
      return 'not recorded';
  }
}

/**
 * Confidence-tier badge (R-INT-2): inferred content must never be visually
 * indistinguishable from confirmed. Colors come from
 * docs/design/production-ui/README.md (confidence-tier palette).
 *
 * The badge says the tier in plain words with the tier code as a small grey
 * suffix (AC-2000). The suffix follows the "Show tier codes" setting; with it
 * off the code is still in the badge's tooltip and accessible name.
 *
 * Pass `provenance` to show the producing method beside the tier; it is a
 * separate label and never changes the tier shown (AC-0244). The producing
 * tier (`producer`, or `provenance.tier`) picks the exact code, and names a
 * Confirmed fact as "Confirmed in code" or "Seen running".
 */
export function TierBadge({
  tier,
  provenance,
  producer,
}: {
  tier: Tier;
  provenance?: { method?: ProducingMethod; tier?: string };
  producer?: string;
}) {
  const showCodes = useShowTierCodes();
  const { label, code } = plainTier(tier, producer ?? provenance?.tier);
  const badge = (
    <span
      className={`tier-badge tier-${tier.toLowerCase()}`}
      title={`${label} · ${code}`}
      aria-label={`${label}, tier ${code}`}
    >
      {label}
      {showCodes && <span className="tier-badge-code">{code}</span>}
    </span>
  );
  if (!provenance) return badge;
  return (
    <span className="tier-badge-group">
      {badge}
      <span className="method-badge" title={methodLabel(provenance.method)}>
        {methodBadge(provenance.method)}
      </span>
    </span>
  );
}
