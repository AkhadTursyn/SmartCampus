import { useMemo, useState } from 'react';
import { Calendar, Clock } from 'lucide-react';
import { ROOM_CATALOG, CURRENT_TIME_MIN, formatTime, type CheckResult, type Room } from '@/lib/roomData';
import { checkSlotInput } from '@/lib/slotInput';
import { buildExplanationInput } from '@/lib/explainTypes';
import type { FilterCriteria } from '@/lib/filteringLogic';
import ExplanationCard from '@/components/ExplanationCard';
import RoomSelector from '@/components/RoomSelector';
import TimeSlotForm from '@/components/TimeSlotForm';
import ResultCard from '@/components/ResultCard';
import BookingsList from '@/components/BookingsList';
import FilterPanel, { slotFromText } from '@/components/FilterPanel';
import RoomCatalog from '@/components/RoomCatalog';

export default function App() {
  const [roomId, setRoomId] = useState(ROOM_CATALOG[0].id);
  const [startStr, setStartStr] = useState('09:30');
  const [endStr, setEndStr] = useState('10:30');
  const [submitted, setSubmitted] = useState(false);
  const [filters, setFilters] = useState<FilterCriteria>({});

  const room: Room = useMemo(
    () => ROOM_CATALOG.find((r) => r.id === roomId) ?? ROOM_CATALOG[0],
    [roomId]
  );

  const result: CheckResult | null = useMemo(() => {
    if (!submitted) return null;
    return checkSlotInput({
      startText: startStr,
      endText: endStr,
      now: CURRENT_TIME_MIN,
      room,
    });
  }, [submitted, startStr, endStr, room]);

  // Keep the availability filter (F5) in sync with the active time inputs.
  const filterCriteria: FilterCriteria = useMemo(
    () => ({ ...filters, slot: slotFromText(startStr, endStr) }),
    [filters, startStr, endStr]
  );

  function handleCheck(e: React.FormEvent) {
    e.preventDefault();
    setSubmitted(true);
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-50 to-slate-100 text-slate-800">
      <div className="mx-auto max-w-3xl px-4 py-8 sm:py-12">
        <header className="mb-8">
          <div className="flex items-center gap-2 text-sky-600">
            <Calendar className="h-6 w-6" />
            <span className="text-sm font-semibold uppercase tracking-wide">Smart Campus</span>
          </div>
          <h1 className="mt-2 text-2xl font-bold sm:text-3xl">Room Availability Checker</h1>
          <p className="mt-2 text-sm text-slate-600">
            Pick a room and a candidate time slot. We tell you if it's available
            without touching any existing bookings.
          </p>
        </header>

        <section className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200 sm:p-6">
          <div className="mb-4 flex items-center gap-2 text-sm text-slate-500">
            <Clock className="h-4 w-4" />
            Current time: <span className="font-semibold text-slate-700">{formatTime(CURRENT_TIME_MIN)}</span>
          </div>

          <form onSubmit={handleCheck} className="space-y-5">
            <RoomSelector rooms={ROOM_CATALOG} roomId={roomId} onChange={setRoomId} />
            <TimeSlotForm
              startStr={startStr}
              endStr={endStr}
              onStartChange={setStartStr}
              onEndChange={setEndStr}
            />
          </form>
        </section>

        {result && (
          <>
            <ResultCard result={result} />
            <ExplanationCard
              input={buildExplanationInput(room.name, startStr, endStr, result)}
            />
          </>
        )}

        <div className="mt-6">
          <FilterPanel rooms={ROOM_CATALOG} criteria={filterCriteria} onCriteriaChange={setFilters} />
        </div>

        <BookingsList room={room} />
        <RoomCatalog rooms={ROOM_CATALOG} />

        <p className="mt-6 text-center text-xs text-slate-400">
          Fictional sample data only — runs entirely in your browser.
        </p>
        <p className="mt-2 text-center text-xs">
          <a href="/room301.html" className="text-sky-600 hover:text-sky-800 underline">
            Open the Room 301 standalone demo (HTML/CSS/JS with T1–T8 runner)
          </a>
        </p>
      </div>
    </div>
  );
}
