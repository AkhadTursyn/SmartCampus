import { describe, it, expect } from 'vitest';
import {
  applyFilters,
  filterNotBlocked,
  filterByCapacity,
  filterByFloor,
  filterByEquipment,
  filterByAvailability,
  type FilterCriteria,
} from '@/lib/filteringLogic';
import { ROOM_CATALOG, type Room } from '@/lib/roomData';

function room(overrides: Partial<Room> = {}): Room {
  return {
    id: 'x',
    name: 'X',
    capacity: 10,
    floor: 1,
    equipment: { whiteboard: false, projector: false, videoCall: false, computers: 0 },
    blocked: false,
    bookings: [],
    ...overrides,
  };
}

describe('F1: filterNotBlocked', () => {
  it('excludes blocked rooms when active', () => {
    expect(filterNotBlocked(room({ blocked: true }), true)).toBe(false);
    expect(filterNotBlocked(room({ blocked: false }), true)).toBe(true);
  });

  it('keeps blocked rooms when inactive', () => {
    expect(filterNotBlocked(room({ blocked: true }), false)).toBe(true);
  });
});

describe('F2: filterByCapacity', () => {
  it('keeps rooms whose capacity meets the minimum', () => {
    expect(filterByCapacity(room({ capacity: 20 }), 20)).toBe(true);
    expect(filterByCapacity(room({ capacity: 20 }), 21)).toBe(false);
  });

  it('passes all rooms when no minimum is given', () => {
    expect(filterByCapacity(room({ capacity: 1 }), undefined)).toBe(true);
  });
});

describe('F3: filterByFloor', () => {
  it('keeps only rooms on the requested floor', () => {
    expect(filterByFloor(room({ floor: 2 }), 2)).toBe(true);
    expect(filterByFloor(room({ floor: 3 }), 2)).toBe(false);
  });

  it('passes all rooms when no floor is given', () => {
    expect(filterByFloor(room({ floor: 5 }), undefined)).toBe(true);
  });
});

describe('F4: filterByEquipment', () => {
  const equipped = room({
    equipment: { whiteboard: true, projector: true, videoCall: false, computers: 4 },
  });

  it('keeps rooms that have every requested feature', () => {
    expect(filterByEquipment(equipped, { projector: true, whiteboard: true })).toBe(true);
  });

  it('rejects rooms missing a requested feature', () => {
    expect(filterByEquipment(equipped, { videoCall: true })).toBe(false);
  });

  it('passes all rooms when nothing is required', () => {
    expect(filterByEquipment(equipped, undefined)).toBe(true);
  });
});

describe('F5: filterByAvailability', () => {
  const booked = room({ bookings: [{ start: 600, end: 660, label: 'Workshop' }] });

  it('rejects a room whose booking overlaps the slot', () => {
    expect(filterByAvailability(booked, { start: 630, end: 690 })).toBe(false);
  });

  it('keeps a room when the slot only touches the booking endpoint', () => {
    expect(filterByAvailability(booked, { start: 660, end: 720 })).toBe(true);
  });

  it('always rejects blocked rooms even with an empty schedule', () => {
    expect(filterByAvailability(room({ blocked: true }), { start: 700, end: 760 })).toBe(false);
  });

  it('passes all rooms when no slot is given', () => {
    expect(filterByAvailability(booked, undefined)).toBe(true);
  });
});

describe('applyFilters: composed pipeline', () => {
  const criteria: FilterCriteria = {
    excludeBlocked: true,
    minCapacity: 10,
    floor: 1,
    requiredEquipment: { projector: true },
    slot: { start: 700, end: 760 },
  };

  it('returns only rooms satisfying every active filter', () => {
    const result = applyFilters(ROOM_CATALOG, criteria);
    // Auditorium: floor 1, capacity 120, projector, free at 11:40–12:40.
    expect(result.map((r) => r.id)).toEqual(['room-d']);
  });

  it('returns the full catalog when no criteria are set', () => {
    expect(applyFilters(ROOM_CATALOG, {})).toHaveLength(ROOM_CATALOG.length);
  });
});
