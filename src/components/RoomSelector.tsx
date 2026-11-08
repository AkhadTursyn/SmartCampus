import { DoorOpen, Users, MapPin } from 'lucide-react';
import type { Room } from '@/lib/roomData';
import { formatTime } from '@/lib/roomData';
import RoomTag from './RoomTag';

interface RoomSelectorProps {
  rooms: Room[];
  roomId: string;
  onChange: (id: string) => void;
}

export default function RoomSelector({ rooms, roomId, onChange }: RoomSelectorProps) {
  const selected = rooms.find((r) => r.id === roomId) ?? rooms[0];

  return (
    <div>
      <label htmlFor="room" className="mb-1.5 block text-sm font-medium text-slate-700">
        <DoorOpen className="mr-1 inline h-4 w-4 align-text-bottom" />
        Select room
      </label>
      <select
        id="room"
        value={roomId}
        onChange={(e) => onChange(e.target.value)}
        className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-200"
      >
        {rooms.map((r) => (
          <option key={r.id} value={r.id}>
            {r.name}
            {r.blocked ? ' — Blocked' : ''}
          </option>
        ))}
      </select>

      {selected && (
        <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-slate-600">
          <RoomTag icon={<Users className="h-3.5 w-3.5" />}>
            Capacity {selected.capacity}
          </RoomTag>
          <RoomTag icon={<MapPin className="h-3.5 w-3.5" />}>
            Floor {selected.floor}
          </RoomTag>
          {selected.equipment.projector && <RoomTag>Projector</RoomTag>}
          {selected.equipment.whiteboard && <RoomTag>Whiteboard</RoomTag>}
          {selected.equipment.videoCall && <RoomTag>Video call</RoomTag>}
          {selected.equipment.computers > 0 && (
            <RoomTag>{selected.equipment.computers} PCs</RoomTag>
          )}
          {selected.bookings.length > 0 && (
            <span className="text-slate-500">
              {selected.bookings.length} booking{selected.bookings.length > 1 ? 's' : ''}
            </span>
          )}
        </div>
      )}
    </div>
  );
}
