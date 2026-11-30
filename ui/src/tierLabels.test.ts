import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { plainTier, plainTierText, producerTierCode, readShowTierCodes, writeShowTierCodes } from './tierLabels';

// AC-2000: plain tier labels keep the exact tier beside them.
describe('plain tier labels', () => {
  it('names a confirmed fact by how it was confirmed only when that is recorded', () => {
    expect(plainTier('Confirmed', 'Deterministic')).toEqual({ label: 'Confirmed in code', code: 'T0' });
    expect(plainTier('Confirmed', 'Dynamic')).toEqual({ label: 'Seen running', code: 'T1' });
    expect(plainTier('Confirmed')).toEqual({ label: 'Confirmed', code: 'T0/T1' });
  });

  it('labels inferred facts by confidence and codes them by the recorded producer', () => {
    expect(plainTier('InferredStrong')).toEqual({ label: 'Likely', code: 'T2' });
    expect(plainTier('InferredWeak')).toEqual({ label: 'Guess', code: 'T3' });
    expect(plainTier('InferredStrong', 'Agentic')).toEqual({ label: 'Likely', code: 'T3' });
    expect(plainTier('InferredWeak', 'Semantic')).toEqual({ label: 'Guess', code: 'T2' });
  });

  it('never names an inferred fact as confirmed, whatever produced it', () => {
    expect(plainTier('InferredStrong', 'Deterministic').label).toBe('Likely');
    expect(plainTier('InferredWeak', 'Dynamic').label).toBe('Guess');
  });

  it('shows a gap as a missing link whatever tier stopped at it', () => {
    expect(plainTier('Gap', 'Deterministic')).toEqual({ label: 'Missing link', code: 'GAP' });
    expect(plainTierText('Gap')).toBe('Missing link · GAP');
    expect(plainTierText('InferredStrong', 'Semantic', false)).toBe('Likely');
  });

  it('gives no code for an unknown producer', () => {
    expect(producerTierCode('Other')).toBeUndefined();
    expect(producerTierCode(undefined)).toBeUndefined();
    expect(plainTier('Confirmed', 'Other')).toEqual({ label: 'Confirmed', code: 'T0/T1' });
  });
});

describe('show tier codes preference', () => {
  beforeEach(() => {
    const values = new Map<string, string>();
    vi.stubGlobal('localStorage', {
      getItem: (key: string) => values.get(key) ?? null,
      setItem: (key: string, value: string) => { values.set(key, value); },
    });
  });
  afterEach(() => vi.unstubAllGlobals());

  it('is on by default and remembers being turned off', () => {
    expect(readShowTierCodes()).toBe(true);
    writeShowTierCodes(false);
    expect(readShowTierCodes()).toBe(false);
  });
});
