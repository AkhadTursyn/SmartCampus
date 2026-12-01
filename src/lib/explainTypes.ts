/**
 * Structured contract between the deterministic checker and the LLM adapter.
 * The adapter receives only these fields — never raw user text or booking data.
 */

export interface ExplanationInput {
  roomLabel: string;
  startTime: string;
  endTime: string;
  isAvailable: boolean;
  reasonCode: ReasonCode;
}

export type ReasonCode =
  | 'AVAILABLE'
  | 'INVALID_RANGE'
  | 'PAST_START'
  | 'EXCESS_DURATION'
  | 'ROOM_BLOCKED'
  | 'CAPACITY_EXCEEDED'
  | 'OVERLAP';

export interface ExplainOutput {
  explanation: string;
}

export type ExplainOutcome =
  | { ok: true; explanation: string }
  | { ok: false; error: string };

/** Any single field longer than this is rejected before reaching the adapter. */
export const MAX_EXPLAIN_FIELD_LENGTH = 100;

/**
 * Reduces a checker result to the first failing rule's code. The checker
 * (bookingRules.ts) stays the single source of truth — this never changes a
 * verdict, it only labels it.
 */
export function toReasonCode(verdict: CheckVerdict, reasons: string[]): ReasonCode {
  if (verdict === 'available') return 'AVAILABLE';
  if (reasons.some((r) => r.startsWith('Overlaps with existing booking'))) return 'OVERLAP';
  if (reasons.some((r) => r.startsWith('This room is currently blocked'))) return 'ROOM_BLOCKED';
  if (reasons.some((r) => r.startsWith('This room fits'))) return 'CAPACITY_EXCEEDED';
  if (reasons.some((r) => r.startsWith('Duration must be between 1 and 120 minutes'))) return 'EXCESS_DURATION';
  if (reasons.some((r) => r.startsWith('Start time must be strictly after'))) return 'PAST_START';
  return 'INVALID_RANGE';
}

type CheckVerdict = 'available' | 'unavailable';

interface CheckLike {
  verdict: CheckVerdict;
  reasons: string[];
}

export function buildExplanationInput(
  roomLabel: string,
  startTime: string,
  endTime: string,
  result: CheckLike
): ExplanationInput {
  return {
    roomLabel,
    startTime,
    endTime,
    isAvailable: result.verdict === 'available',
    reasonCode: toReasonCode(result.verdict, result.reasons),
  };
}

/** Strips control characters and code-fence style injection attempts. */
export function sanitizeTextField(value: string): string {
  return value.replace(/[\u0000-\u001f\u007f`]/g, '').trim();
}

/**
 * Boundary validation for every field of an ExplanationInput. Returns the
 * sanitized input, or a human-readable error.
 */
export function validateExplanationInput(
  input: unknown
): { ok: true; value: ExplanationInput } | { ok: false; error: string } {
  if (input === null || typeof input !== 'object') {
    return { ok: false, error: 'Explanation request must be an object.' };
  }
  const raw = input as Record<string, unknown>;
  const roomLabel = sanitizeTextField(String(raw.roomLabel ?? ''));
  const startTime = sanitizeTextField(String(raw.startTime ?? ''));
  const endTime = sanitizeTextField(String(raw.endTime ?? ''));

  if (!roomLabel || !startTime || !endTime) {
    return { ok: false, error: 'Room and time fields are required.' };
  }
  for (const [name, value] of [
    ['Room name', roomLabel],
    ['Start time', startTime],
    ['End time', endTime],
  ] as const) {
    if (value.length > MAX_EXPLAIN_FIELD_LENGTH) {
      return { ok: false, error: `${name} is too long (max ${MAX_EXPLAIN_FIELD_LENGTH} characters).` };
    }
  }
  const isAvailable = raw.isAvailable === true;
  const reasonCode = raw.reasonCode;
  const validCodes: ReasonCode[] = [
    'AVAILABLE',
    'INVALID_RANGE',
    'PAST_START',
    'EXCESS_DURATION',
    'ROOM_BLOCKED',
    'CAPACITY_EXCEEDED',
    'OVERLAP',
  ];
  if (typeof reasonCode !== 'string' || !validCodes.includes(reasonCode as ReasonCode)) {
    return { ok: false, error: 'Unknown reason code.' };
  }
  return {
    ok: true,
    value: { roomLabel, startTime, endTime, isAvailable, reasonCode: reasonCode as ReasonCode },
  };
}

/** Output-shape guard: at most two sentences, non-empty, reasonable length. */
export function validateExplanationOutput(text: unknown): { ok: true; explanation: string } | { ok: false; error: string } {
  if (typeof text !== 'string') return { ok: false, error: 'Explanation must be a string.' };
  const trimmed = sanitizeTextField(text);
  if (!trimmed) return { ok: false, error: 'Explanation is empty.' };
  if (trimmed.length > 400) return { ok: false, error: 'Explanation is too long.' };
  const sentences = trimmed.split(/[.!?]+(?:\s|$)/).filter((s) => s.trim().length > 0).length;
  if (sentences > 2) return { ok: false, error: 'Explanation must be at most two sentences.' };
  return { ok: true, explanation: trimmed };
}
