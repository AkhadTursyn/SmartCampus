import { Users, MapPin, Ban } from 'lucide-react';
import type { Room } from '@/lib/roomData';
import { formatTime } from '@/lib/roomData';
import RoomTag from './RoomTag';

export default function RoomCatalog({ rooms }: { rooms: Room[] }) {
  return (
    <section className="mt-6">
      <h2 className="mb-3 text-sm font-semibold text-slate-700">
        Room catalog
      </h2>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {rooms.map((room) => (
          <article
            key={room.id}
            className={`rounded-2xl bg-white p-4 ring-1 transition ${
              room.blocked ? 'ring-red-200' : 'ring-slate-200'
            }`}
          >
            <div className="flex items-start justify-between gap-2">
              <h3 className="text-sm font-semibold text-slate-800">{room.name}</h3>
              {room.blocked && (
                <span className="inline-flex items-center gap-1 rounded-full bg-red-50 px-2 py-0.5 text-xs font-medium text-red-600">
                  <Ban className="h-3 w-3" /> Blocked
                </span>
              )}
            </div>
            <div className="mt-2 flex flex-wrap gap-2">
              <RoomTag icon={<Users className="h-3.5 w-3.5" />}>{room.capacity}</RoomTag>
              <RoomTag icon={<MapPin className="h-3.5 w-3.5" />}>Floor {room.floor}</RoomTag>
              {room.equipment.projector && <RoomTag>Projector</RoomTag>}
              {room.equipment.whiteboard && <RoomTag>Whiteboard</RoomTag>}
              {room.equipment.videoCall && <RoomTag>Video call</RoomTag>}
              {room.equipment.computers > 0 && <RoomTag>{room.equipment.computers} PCs</RoomTag>}
            </div>
            {room.bookings.length > 0 ? (
              <ul className="mt-3 space-y-1 text-xs text-slate-500">
                {room.bookings.map((b, i) => (
                  <li key={i}>
                    {b.label} — {formatTime(b.start)}–{formatTime(b.end)}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-3 text-xs text-slate-400">No existing bookings.</p>
            )}
          </article>
        ))}
      </div>
    </section>
  );
}
