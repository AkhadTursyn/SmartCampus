import { describe, it, expect } from 'vitest';
import { checkSlotInput, parseTimeOfDay } from '@/lib/slotInput';
import { ROOM_CATALOG, CURRENT_TIME_MIN } from '@/lib/roomData';

describe('parseTimeOfDay', () => {
  it('parses HH:MM into minutes since midnight', () => {
    expect(parseTimeOfDay('09:30')).toBe(570);
    expect(parseTimeOfDay(' 9:05 ')).toBe(545);
  });

  it('accepts 24:00 as the end of day', () => {
    expect(parseTimeOfDay('24:00')).toBe(1440);
  });

  it('rejects malformed or out-of-range values', () => {
    expect(parseTimeOfDay('')).toBeNull();
    expect(parseTimeOfDay('9.30')).toBeNull();
    expect(parseTimeOfDay('25:00')).toBeNull();
    expect(parseTimeOfDay('10:60')).toBeNull();
  });
});

describe('checkSlotInput', () => {
  const room = ROOM_CATALOG[0];

  it('returns the format message when either time cannot be parsed', () => {
    const res = checkSlotInput({ startText: 'abc', endText: '10:00', now: CURRENT_TIME_MIN, room });
    expect(res.verdict).toBe('unavailable');
    expect(res.reasons).toEqual(['Enter start and end times as HH:MM (24-hour).']);
  });

  it('delegates valid input to the booking rules', () => {
    const res = checkSlotInput({ startText: '11:00', endText: '12:00', now: CURRENT_TIME_MIN, room });
    expect(res.verdict).toBe('available');
  });

  it('flags an overlap with the sample booking', () => {
    const res = checkSlotInput({ startText: '10:30', endText: '11:30', now: CURRENT_TIME_MIN, room });
    expect(res.verdict).toBe('unavailable');
    expect(res.reasons.some((r) => /overlap/i.test(r))).toBe(true);
  });

  it('does not mutate the sample room fixtures', () => {
    const snapshot = structuredClone(ROOM_CATALOG);
    checkSlotInput({ startText: '10:30', endText: '11:30', now: CURRENT_TIME_MIN, room });
    expect(ROOM_CATALOG).toEqual(snapshot);
  });
});
