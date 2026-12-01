import { MAX_DURATION } from '@/lib/roomData';
import { parseTimeOfDay } from '@/lib/slotInput';

interface TimeSlotFormProps {
  startStr: string;
  endStr: string;
  onStartChange: (v: string) => void;
  onEndChange: (v: string) => void;
}

export default function TimeSlotForm({
  startStr,
  endStr,
  onStartChange,
  onEndChange,
}: TimeSlotFormProps) {
  const startMin = parseTimeOfDay(startStr);
  const endMin = parseTimeOfDay(endStr);
  const duration =
    startMin !== null && endMin !== null && endMin > startMin ? endMin - startMin : null;

  return (
    <>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="start" className="mb-1.5 block text-sm font-medium text-slate-700">
            Start time (HH:MM, 24h)
          </label>
          <input
            id="start"
            type="text"
            inputMode="numeric"
            value={startStr}
            onChange={(e) => onStartChange(e.target.value)}
            placeholder="09:30"
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-200"
          />
        </div>
        <div>
          <label htmlFor="end" className="mb-1.5 block text-sm font-medium text-slate-700">
            End time (HH:MM, 24h)
          </label>
          <input
            id="end"
            type="text"
            inputMode="numeric"
            value={endStr}
            onChange={(e) => onEndChange(e.target.value)}
            placeholder="10:30"
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-200"
          />
        </div>
      </div>

      {duration !== null && (
        <div className="text-xs text-slate-500">
          Requested duration: {duration} min
          {duration > MAX_DURATION ? (
            <span className="ml-2 text-red-600">exceeds the limit (between 1 and 120 minutes, 2 hours maximum)</span>
          ) : null}
        </div>
      )}

      <button
        type="submit"
        className="w-full rounded-lg bg-sky-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-sky-700 focus:outline-none focus:ring-2 focus:ring-sky-300 active:bg-sky-800"
      >
        Check availability
      </button>
    </>
  );
}
