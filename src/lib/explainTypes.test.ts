import { describe, expect, it } from 'vitest';
import {
  buildExplanationInput,
  sanitizeTextField,
  validateExplanationInput,
  validateExplanationOutput,
  toReasonCode,
} from './explainTypes';

const validInput = {
  roomLabel: 'Library Study Room B2',
  startTime: '10:30',
  endTime: '11:30',
  isAvailable: false,
  reasonCode: 'OVERLAP',
};

describe('toReasonCode', () => {
  it('maps available verdicts to AVAILABLE', () => {
    expect(toReasonCode('available', [])).toBe('AVAILABLE');
  });

  it('maps each failure category', () => {
    expect(toReasonCode('unavailable', ['Overlaps with existing booking "x" (10:00–11:00).'])).toBe('OVERLAP');
    expect(toReasonCode('unavailable', ['This room is currently blocked and cannot be booked.'])).toBe('ROOM_BLOCKED');
    expect(toReasonCode('unavailable', ['This room fits 8 people (requested 9).'])).toBe('CAPACITY_EXCEEDED');
    expect(toReasonCode('unavailable', ['Duration must be between 1 and 120 minutes (2 hours maximum).'])).toBe('EXCESS_DURATION');
    expect(toReasonCode('unavailable', ['Start time must be strictly after the current time.'])).toBe('PAST_START');
    expect(toReasonCode('unavailable', ['End time must be after start time.'])).toBe('INVALID_RANGE');
  });
});

describe('buildExplanationInput', () => {
  it('never flips an unavailable verdict', () => {
    const input = buildExplanationInput('Room A', '09:00', '10:00', {
      verdict: 'unavailable',
      reasons: ['Overlaps with existing booking "Database Workshop" (10:00–11:00).'],
    });
    expect(input.isAvailable).toBe(false);
    expect(input.reasonCode).toBe('OVERLAP');
  });

  it('marks available results as available', () => {
    const input = buildExplanationInput('Room A', '09:00', '10:00', { verdict: 'available', reasons: [] });
    expect(input.isAvailable).toBe(true);
    expect(input.reasonCode).toBe('AVAILABLE');
  });
});

describe('sanitizeTextField', () => {
  it('strips control characters and backticks', () => {
    expect(sanitizeTextField('ok\nnow`inj`')).toBe('oknowinj');
  });
});

describe('validateExplanationInput', () => {
  it('accepts a well-formed payload', () => {
    const r = validateExplanationInput(validInput);
    expect(r.ok).toBe(true);
  });

  it('rejects non-objects and missing fields', () => {
    expect(validateExplanationInput(null).ok).toBe(false);
    expect(validateExplanationInput('text').ok).toBe(false);
    expect(validateExplanationInput({ ...validInput, roomLabel: '' }).ok).toBe(false);
    expect(validateExplanationInput({ ...validInput, startTime: '  ' }).ok).toBe(false);
  });

  it('rejects fields over 100 characters', () => {
    const r = validateExplanationInput({ ...validInput, roomLabel: 'x'.repeat(101) });
    expect(r.ok).toBe(false);
  });

  it('rejects unknown reason codes', () => {
    expect(validateExplanationInput({ ...validInput, reasonCode: 'HACKED' }).ok).toBe(false);
  });

  it('coerces isAvailable to a boolean', () => {
    const r = validateExplanationInput({ ...validInput, isAvailable: 'yes' });
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.value.isAvailable).toBe(false);
  });
});

describe('validateExplanationOutput', () => {
  it('accepts one- and two-sentence explanations', () => {
    expect(validateExplanationOutput('Room is free. Enjoy your meeting.').ok).toBe(true);
    expect(validateExplanationOutput('Room is free.').ok).toBe(true);
  });

  it('rejects three or more sentences', () => {
    expect(validateExplanationOutput('One. Two. Three.').ok).toBe(false);
  });

  it('rejects empty, non-string, and overly long output', () => {
    expect(validateExplanationOutput('   ').ok).toBe(false);
    expect(validateExplanationOutput(42).ok).toBe(false);
    expect(validateExplanationOutput('a'.repeat(401)).ok).toBe(false);
  });
});
