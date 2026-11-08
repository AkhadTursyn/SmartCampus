import { checkAvailability } from './bookingRules';
import type { CheckResult, Room } from './roomData';

export function parseTimeOfDay(value: string): number | null {
  if (value.trim() === '24:00') return 1440;
  const m = /^(\d{1,2}):(\d{2})$/.exec(value.trim());
  if (!m) return null;
  const h = Number(m[1]);
  const min = Number(m[2]);
  if (h < 0 || h > 23 || min < 0 || min > 59) return null;
  return h * 60 + min;
}

export interface SlotInput {
  startText: string;
  endText: string;
  now: number;
  room: Room;
}

export function checkSlotInput({ startText, endText, now, room }: SlotInput): CheckResult {
  const start = parseTimeOfDay(startText);
  const end = parseTimeOfDay(endText);
  if (start === null || end === null) {
    return {
      verdict: 'unavailable',
      reasons: ['Enter start and end times as HH:MM (24-hour).'],
    };
  }
  return checkAvailability({ start, end, now, room });
}
