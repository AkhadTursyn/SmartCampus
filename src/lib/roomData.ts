/**
 * Shared domain types and the room catalog.
 * The catalog is immutable fixture data — no module mutates these objects.
 */

export interface Booking {
  start: number; // minutes since midnight, 0–1440
  end: number;
  label: string;
}

export interface Equipment {
  whiteboard: boolean;
  projector: boolean;
  videoCall: boolean;
  computers: number;
}

export interface Room {
  id: string;
  name: string;
  capacity: number;
  floor: number;
  equipment: Equipment;
  blocked: boolean;
  bookings: Booking[];
}

export interface CheckRequest {
  start: number;
  end: number;
  now: number;
  room: Room;
  /** Optional people count for the capacity rule (AC7). */
  attendees?: number;
}

export type Verdict = 'available' | 'unavailable';

export interface CheckResult {
  verdict: Verdict;
  reasons: string[];
}

export const MIN_IN_DAY = 1440;
export const MAX_DURATION = 120;

export const CURRENT_TIME_MIN = 540; // 09:00

export const ROOM_CATALOG: Room[] = [
  {
    id: 'room-a',
    name: 'Engineering Lab A — Block C',
    capacity: 24,
    floor: 2,
    equipment: { whiteboard: true, projector: true, videoCall: false, computers: 20 },
    blocked: false,
    bookings: [{ start: 600, end: 660, label: 'Database Workshop' }], // 10:00–11:00
  },
  {
    id: 'room-b',
    name: 'Library Study Room B2',
    capacity: 8,
    floor: 1,
    equipment: { whiteboard: true, projector: false, videoCall: false, computers: 0 },
    blocked: false,
    bookings: [
      { start: 600, end: 660, label: 'Database Workshop' },
      { start: 720, end: 780, label: 'Reading Circle' },
    ],
  },
  {
    id: 'room-c',
    name: 'Seminar Room 7 — Maintenance',
    capacity: 16,
    floor: 3,
    equipment: { whiteboard: true, projector: true, videoCall: true, computers: 0 },
    blocked: true,
    bookings: [],
  },
  {
    id: 'room-d',
    name: 'Auditorium — Main Hall',
    capacity: 120,
    floor: 1,
    equipment: { whiteboard: false, projector: true, videoCall: true, computers: 0 },
    blocked: false,
    bookings: [{ start: 840, end: 960, label: 'Guest Lecture' }], // 14:00–16:00
  },
  {
    id: 'room-e',
    name: 'Collab Pod E4',
    capacity: 6,
    floor: 4,
    equipment: { whiteboard: true, projector: false, videoCall: true, computers: 4 },
    blocked: false,
    bookings: [],
  },
];

/** Backwards-compatible alias used by existing tests. */
export const SAMPLE_ROOMS = ROOM_CATALOG;

export function formatTime(min: number): string {
  const h = Math.floor(min / 60);
  const m = min % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

/** Half-open overlap test: touching endpoints (end == start) are NOT an overlap. */
export function overlaps(a: Booking, start: number, end: number): boolean {
  return start < a.end && end > a.start;
}
