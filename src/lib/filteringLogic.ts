/**
 * Room filtering logic (F1–F5). Each filter is a pure function that takes a
 * room and a criterion and returns a boolean; `applyFilters` composes them.
 *
 * F1  Exclude blocked rooms.
 * F2  Keep only rooms whose capacity >= the requested headcount.
 * F3  Keep only rooms on the requested floor.
 * F4  Keep only rooms equipped with every requested feature.
 * F5  Keep only rooms free of bookings for the requested [start, end) slot.
 */

import { overlaps, type Room } from './roomData';

export interface FilterCriteria {
  excludeBlocked?: boolean;
  minCapacity?: number;
  floor?: number;
  requiredEquipment?: Partial<{
    whiteboard: boolean;
    projector: boolean;
    videoCall: boolean;
    computers: boolean;
  }>;
  /** Slot to check for availability. Omit to skip the availability filter. */
  slot?: { start: number; end: number };
}

export function filterNotBlocked(room: Room, active: boolean): boolean {
  return !active || !room.blocked;
}

export function filterByCapacity(room: Room, min?: number): boolean {
  return min === undefined || room.capacity >= min;
}

export function filterByFloor(room: Room, floor?: number): boolean {
  return floor === undefined || room.floor === floor;
}

export function filterByEquipment(
  room: Room,
  required?: FilterCriteria['requiredEquipment']
): boolean {
  if (!required) return true;
  return (Object.keys(required) as (keyof typeof required)[]).every(
    (key) => room.equipment[key] === required[key]
  );
}

export function filterByAvailability(
  room: Room,
  slot?: { start: number; end: number }
): boolean {
  if (!slot) return true;
  if (room.blocked) return false;
  return !room.bookings.some((b) => overlaps(b, slot.start, slot.end));
}

export function applyFilters(rooms: Room[], criteria: FilterCriteria): Room[] {
  return rooms.filter(
    (room) =>
      filterNotBlocked(room, criteria.excludeBlocked ?? false) &&
      filterByCapacity(room, criteria.minCapacity) &&
      filterByFloor(room, criteria.floor) &&
      filterByEquipment(room, criteria.requiredEquipment) &&
      filterByAvailability(room, criteria.slot)
  );
}
