import { useSyncExternalStore } from 'react';
import type { Tier } from './store';

/**
 * Plain-language names for the confidence tiers (AC-2000). The words say what
 * a person can rely on; the tier code stays beside them as a small suffix so
 * the exact tier is never hidden or changed (R-INT-2).
 */
export const PLAIN_TIER_LABELS: Record<Tier, string> = {
  Confirmed: 'Confirmed',
  InferredStrong: 'Likely',
  InferredWeak: 'Guess',
  Gap: 'Missing link',
};

/** The code shown when the producing tier of a fact is not known. */
const CONFIDENCE_CODES: Record<Tier, string> = {
  Confirmed: 'T0/T1',
  InferredStrong: 'T2',
  InferredWeak: 'T3',
  Gap: 'GAP',
};

const PRODUCER_CODES: Record<string, string> = {
  Deterministic: 'T0',
  Dynamic: 'T1',
  Semantic: 'T2',
  Agentic: 'T3',
};

/** `T0`–`T3` for a recorded producing tier, or undefined when it is not one. */
export function producerTierCode(producer: string | undefined): string | undefined {
  return producer === undefined ? undefined : PRODUCER_CODES[producer];
}

export interface PlainTier {
  /** Plain words for the badge. */
  label: string;
  /** Tier code for the grey suffix. */
  code: string;
}

/**
 * Plain label and code for a fact. The label follows the recorded confidence.
 * A Confirmed fact is named by how it was confirmed only when its producing
 * tier is recorded: "Confirmed in code" (T0) or "Seen running" (T1). The code
 * is the recorded producing tier when there is one, never a guess at it.
 */
export function plainTier(confidence: Tier, producer?: string): PlainTier {
  if (confidence === 'Gap') return { label: PLAIN_TIER_LABELS.Gap, code: CONFIDENCE_CODES.Gap };
  const code = producerTierCode(producer) ?? CONFIDENCE_CODES[confidence];
  if (confidence === 'Confirmed' && producer === 'Deterministic') return { label: 'Confirmed in code', code };
  if (confidence === 'Confirmed' && producer === 'Dynamic') return { label: 'Seen running', code };
  return { label: PLAIN_TIER_LABELS[confidence], code };
}

/** `Likely · T2`: the plain label with its code, for text that cannot hold a badge. */
export function plainTierText(confidence: Tier, producer?: string, showCode = true): string {
  const { label, code } = plainTier(confidence, producer);
  return showCode ? `${label} · ${code}` : label;
}

const KEY = 'cartograph.tier-codes.shown';
const listeners = new Set<() => void>();

/** Whether tier codes show beside the plain labels. On until turned off in Settings. */
export function readShowTierCodes(): boolean {
  try { return localStorage.getItem(KEY) !== 'false'; } catch { return true; }
}

export function writeShowTierCodes(shown: boolean): void {
  try { localStorage.setItem(KEY, String(shown)); } catch { /* Preference is optional. */ }
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** The "Show tier codes" preference; every badge follows a change at once. */
export function useShowTierCodes(): boolean {
  return useSyncExternalStore(subscribe, readShowTierCodes, () => true);
}
