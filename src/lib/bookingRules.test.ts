import { describe, it, expect } from 'vitest';
import {
  checkAvailability,
  validateRange,
  validateFuture,
  validateDuration,
  validateNotBlocked,
  validateCapacity,
  validateNoOverlap,
} from '@/lib/bookingRules';
import { ROOM_CATALOG, CURRENT_TIME_MIN, type Booking, type Room } from '@/lib/roomData';

const NOW = 540; // 09:00

function makeRoom(bookings: Booking[], blocked = false, capacity = 10): Room {
  return {
    id: 'test-room',
    name: 'Test Room',
    capacity,
    floor: 1,
    equipment: { whiteboard: true, projector: false, videoCall: false, computers: 0 },
    blocked,
    bookings,
  };
}

describe('AC1: start must be strictly after the current time', () => {
  it('rejects a start time before the current time', () => {
    const res = checkAvailability({ start: 500, end: 560, now: NOW, room: makeRoom([]) });
    expect(res.verdict).toBe('unavailable');
    expect(res.reasons.some((r) => /strictly after the current time/i.test(r))).toBe(true);
  });

  it('rejects a start time equal to the current time', () => {
    const res = checkAvailability({ start: NOW, end: NOW + 60, now: NOW, room: makeRoom([]) });
    expect(res.verdict).toBe('unavailable');
    expect(validateFuture(NOW, NOW)).toHaveLength(1);
  });

  it('accepts a start time one minute after the current time', () => {
    const res = checkAvailability({ start: NOW + 1, end: NOW + 61, now: NOW, room: makeRoom([]) });
    expect(res.verdict).toBe('available');
  });
});

describe('AC2: reversed or empty intervals are rejected', () => {
  it('rejects an end time before the start time', () => {
    const res = checkAvailability({ start: 800, end: 700, now: NOW, room: makeRoom([]) });
    expect(res.verdict).toBe('unavailable');
    expect(res.reasons.some((r) => /after start time/i.test(r))).toBe(true);
  });

  it('rejects a zero-length interval (end == start)', () => {
    const res = checkAvailability({ start: 700, end: 700, now: NOW, room: makeRoom([]) });
    expect(res.verdict).toBe('unavailable');
    expect(res.reasons.some((r) => /after start time/i.test(r))).toBe(true);
  });

  it('accepts an end time of 1440 (end of day) when otherwise valid', () => {
    const res = checkAvailability({ start: 1320, end: 1440, now: NOW, room: makeRoom([]) });
    expect(res.verdict).toBe('available');
  });
});

describe('AC3: duration must not exceed 120 minutes', () => {
  it('accepts exactly 120 minutes', () => {
    const res = checkAvailability({ start: 700, end: 820, now: NOW, room: makeRoom([]) });
    expect(res.verdict).toBe('available');
    expect(res.reasons).toHaveLength(0);
  });

  it('rejects 121 minutes with a precise message', () => {
    const res = checkAvailability({ start: 700, end: 821, now: NOW, room: makeRoom([]) });
    expect(res.verdict).toBe('unavailable');
    expect(res.reasons).toContain('Duration must be between 1 and 120 minutes (2 hours maximum).');
  });

  it('validateDuration returns empty for exactly 120 and a reason for 121', () => {
    expect(validateDuration(700, 820)).toHaveLength(0);
    expect(validateDuration(700, 821)).toHaveLength(1);
  });

  it('duration regression: 0, 120 and 121 minutes with correct messages', () => {
    // 0 minutes (zero-length interval) — rejected by the range rule, not the duration rule.
    expect(validateRange(700, 700)).toContain('End time must be after start time.');
    // Exactly 120 minutes — accepted, no reasons.
    expect(validateDuration(700, 820)).toHaveLength(0);
    // 121 minutes — rejected with the required specific message.
    expect(validateDuration(700, 821)).toEqual([
      'Duration must be between 1 and 120 minutes (2 hours maximum).',
    ]);
  });

  it('duration regression: end-to-end checks at 0/120/121 leave bookings unchanged', () => {
    const bookings: Booking[] = [{ start: 600, end: 660, label: 'Database Workshop' }];
    const room = makeRoom(bookings);
    const snapshot = structuredClone(ROOM_CATALOG);
    const bookingSnapshot = structuredClone(bookings);

    for (const [s, e] of [[700, 700], [700, 820], [700, 821]] as const) {
      const res = checkAvailability({ start: s, end: e, now: NOW, room });
      if (e - s === 0) {
        expect(res.verdict).toBe('unavailable');
        expect(res.reasons).toContain('End time must be after start time.');
      }
      if (e - s === 121) {
        expect(res.verdict).toBe('unavailable');
        expect(res.reasons).toContain('Duration must be between 1 and 120 minutes (2 hours maximum).');
      }
    }

    expect(ROOM_CATALOG).toEqual(snapshot);
    expect(room.bookings).toEqual(bookingSnapshot);
    expect(room.bookings).toBe(bookings);
  });
});

describe('AC4: blocked rooms cannot be booked', () => {
  it('rejects a valid slot in a blocked room', () => {
    const blocked = ROOM_CATALOG.find((r) => r.blocked)!;
    const res = checkAvailability({ start: 700, end: 760, now: CURRENT_TIME_MIN, room: blocked });
    expect(res.verdict).toBe('unavailable');
    expect(res.reasons.some((r) => /currently blocked/i.test(r))).toBe(true);
  });

  it('validateNotBlocked returns no reason for an open room', () => {
    expect(validateNotBlocked(makeRoom([]))).toHaveLength(0);
  });
});

describe('AC5: overlapping bookings are rejected', () => {
  const existing: Booking[] = [{ start: 600, end: 660, label: 'Workshop' }];

  it.each([
    ['partial overlap at the start', 570, 610],
    ['partial overlap at the end', 650, 690],
    ['request fully inside the booking', 610, 650],
    ['request fully containing the booking', 590, 670],
    ['identical interval', 600, 660],
  ])('rejects %s', (_label, start, end) => {
    const res = checkAvailability({ start, end, now: NOW, room: makeRoom(existing) });
    expect(res.verdict).toBe('unavailable');
    expect(res.reasons.some((r) => /overlaps with existing booking "Workshop"/i.test(r))).toBe(true);
  });
});

describe('AC6: bookings touching only at endpoints are allowed', () => {
  const existing: Booking[] = [{ start: 600, end: 660, label: 'Workshop' }];

  it('allows a slot that ends exactly when an existing booking starts', () => {
    const res = checkAvailability({ start: 541, end: 600, now: NOW, room: makeRoom(existing) });
    expect(res.verdict).toBe('available');
    expect(res.reasons).toHaveLength(0);
  });

  it('allows a slot that starts exactly when an existing booking ends', () => {
    const res = checkAvailability({ start: 660, end: 720, now: NOW, room: makeRoom(existing) });
    expect(res.verdict).toBe('available');
    expect(res.reasons).toHaveLength(0);
  });

  it('validateNoOverlap is empty for a touching interval and non-empty for an overlap', () => {
    expect(validateNoOverlap(660, 720, makeRoom(existing))).toHaveLength(0);
    expect(validateNoOverlap(650, 690, makeRoom(existing))).toHaveLength(1);
  });
});

describe('AC7: capacity must be respected', () => {
  it('accepts a headcount exactly equal to capacity', () => {
    const res = checkAvailability({ start: 700, end: 760, now: NOW, room: makeRoom([], false, 8), attendees: 8 });
    expect(res.verdict).toBe('available');
    expect(res.reasons).toHaveLength(0);
  });

  it('rejects a headcount one above capacity', () => {
    const res = checkAvailability({ start: 700, end: 760, now: NOW, room: makeRoom([], false, 8), attendees: 9 });
    expect(res.verdict).toBe('unavailable');
    expect(res.reasons.some((r) => /fits 8 people \(requested 9\)/i.test(r))).toBe(true);
  });

  it('validateCapacity is a no-op when attendees is omitted', () => {
    expect(validateCapacity(makeRoom([], false, 8))).toHaveLength(0);
  });
});

describe('range validation (AC2 bounds)', () => {
  it('validateRange flags non-integer inputs', () => {
    expect(validateRange(700.5, 760)).toContain('Start and end times must be whole minutes.');
  });

  it('validateRange flags start out of bounds', () => {
    expect(validateRange(1440, 1500)).toContain('Start time must be between 0 and 1439 minutes (inclusive).');
  });

  it('validateRange flags end out of bounds', () => {
    expect(validateRange(700, 1441)).toContain('End time must be between 1 and 1440 minutes (inclusive).');
  });
});

describe('fixtures are not mutated', () => {
  it('leaves ROOM_CATALOG unchanged across checks that produce reasons and passes', () => {
    const snapshot = structuredClone(ROOM_CATALOG);
    const bookingRefs = ROOM_CATALOG.map((r) => r.bookings);

    for (const room of ROOM_CATALOG) {
      checkAvailability({ start: 630, end: 690, now: CURRENT_TIME_MIN, room });
      checkAvailability({ start: 700, end: 760, now: CURRENT_TIME_MIN, room });
      checkAvailability({ start: 800, end: 700, now: CURRENT_TIME_MIN, room });
    }

    expect(ROOM_CATALOG).toEqual(snapshot);
    ROOM_CATALOG.forEach((r, i) => expect(r.bookings).toBe(bookingRefs[i]));
  });

  it('checking availability does not mutate the original bookings array', () => {
    const bookings: Booking[] = [{ start: 700, end: 760, label: 'Existing' }];
    const room = makeRoom(bookings);
    const snapshot = bookings.map((b) => ({ ...b }));
    checkAvailability({ start: 730, end: 790, now: NOW, room });
    expect(room.bookings).toEqual(snapshot);
    expect(room.bookings).toBe(bookings);
  });
});
