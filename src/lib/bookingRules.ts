/**
 * Booking rule validation (AC1–AC7). Every function is pure: it reads its
 * inputs, returns reasons, and never mutates the room or its bookings.
 *
 * AC1  Start must be strictly after the current time.
 * AC2  End must be after start (no reversed or zero-length intervals).
 * AC3  Duration must not exceed 120 minutes.
 * AC4  Blocked rooms cannot be booked.
 * AC5  No overlap with existing bookings (partial overlap is a conflict).
 * AC6  Touching endpoints are allowed (end == existing.start, etc.).
 * AC7  The requested headcount must not exceed the room's capacity.
 */

import {
  MAX_DURATION,
  MIN_IN_DAY,
  formatTime,
  overlaps,
  type Booking,
  type CheckRequest,
  type CheckResult,
  type Room,
} from './roomData';

function isInt(n: number): boolean {
  return Number.isInteger(n);
}

export function validateRange(start: number, end: number): string[] {
  const reasons: string[] = [];

  if (!isInt(start) || !isInt(end)) {
    reasons.push('Start and end times must be whole minutes.');
  }
  if (isInt(start) && (start < 0 || start >= MIN_IN_DAY)) {
    reasons.push('Start time must be between 0 and 1439 minutes (inclusive).');
  }
  if (isInt(end) && (end <= 0 || end > MIN_IN_DAY)) {
    reasons.push('End time must be between 1 and 1440 minutes (inclusive).');
  }
  if (isInt(start) && isInt(end) && start >= end) {
    reasons.push('End time must be after start time.');
  }
  return reasons;
}

export function validateFuture(start: number, now: number): string[] {
  if (isInt(start) && start <= now) {
    return ['Start time must be strictly after the current time.'];
  }
  return [];
}

export function validateDuration(start: number, end: number): string[] {
  if (isInt(start) && isInt(end) && end - start > MAX_DURATION) {
    return [`Duration cannot exceed ${MAX_DURATION} minutes (requested ${end - start} minutes).`];
  }
  return [];
}

export function validateNotBlocked(room: Room): string[] {
  return room.blocked ? ['This room is currently blocked and cannot be booked.'] : [];
}

export function validateCapacity(room: Room, attendees?: number): string[] {
  if (attendees !== undefined && attendees > room.capacity) {
    return [
      `This room fits ${room.capacity} people (requested ${attendees}).`,
    ];
  }
  return [];
}

export function validateNoOverlap(start: number, end: number, room: Room): string[] {
  if (!isInt(start) || !isInt(end) || start >= end) return [];
  const reasons: string[] = [];
  for (const b of room.bookings) {
    if (overlaps(b, start, end)) {
      reasons.push(
        `Overlaps with existing booking "${b.label}" (${formatTime(b.start)}–${formatTime(b.end)}). Touching endpoints are allowed.`
      );
    }
  }
  return reasons;
}

export function checkAvailability(req: CheckRequest): CheckResult {
  const { start, end, now, room, attendees } = req;
  const reasons: string[] = [
    ...validateRange(start, end),
    ...validateFuture(start, now),
    ...validateDuration(start, end),
    ...validateNotBlocked(room),
    ...validateCapacity(room, attendees),
    ...validateNoOverlap(start, end, room),
  ];

  return { verdict: reasons.length === 0 ? 'available' : 'unavailable', reasons };
}
