import { Ban, Clock } from 'lucide-react';
import type { Room } from '@/lib/roomData';
import { formatTime } from '@/lib/roomData';

export default function BookingsList({ room }: { room: Room }) {
  return (
    <section className="mt-6 rounded-2xl bg-white p-5 ring-1 ring-slate-200 sm:p-6">
      <h2 className="mb-3 text-sm font-semibold text-slate-700">
        Existing bookings for {room.name}
      </h2>
      {room.blocked ? (
        <div className="flex items-center gap-2 text-sm text-red-600">
          <Ban className="h-4 w-4" /> Room is blocked — no bookings can be added.
        </div>
      ) : room.bookings.length === 0 ? (
        <p className="text-sm text-slate-500">No existing bookings.</p>
      ) : (
        <ul className="space-y-2">
          {room.bookings.map((b, i) => (
            <li
              key={i}
              className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2 text-sm"
            >
              <span className="font-medium text-slate-700">{b.label}</span>
              <span className="inline-flex items-center gap-1 text-slate-500">
                <Clock className="h-3.5 w-3.5" />
                {formatTime(b.start)}–{formatTime(b.end)}
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
