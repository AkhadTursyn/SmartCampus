import { SlidersHorizontal } from 'lucide-react';
import { applyFilters, type FilterCriteria } from '@/lib/filteringLogic';
import type { Room } from '@/lib/roomData';
import { parseTimeOfDay } from '@/lib/slotInput';

interface FilterPanelProps {
  rooms: Room[];
  criteria: FilterCriteria;
  onCriteriaChange: (next: FilterCriteria) => void;
}

const FLOORS = [1, 2, 3, 4];

export default function FilterPanel({ rooms, criteria, onCriteriaChange }: FilterPanelProps) {
  const matches = applyFilters(rooms, criteria);

  function toggleEquipment(key: 'projector' | 'whiteboard' | 'videoCall' | 'computers') {
    const current = criteria.requiredEquipment ?? {};
    onCriteriaChange({
      ...criteria,
      requiredEquipment: { ...current, [key]: !current[key] },
    });
  }

  return (
    <section className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200 sm:p-6">
      <div className="mb-4 flex items-center justify-between">
        <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-700">
          <SlidersHorizontal className="h-4 w-4" />
          Find a room
        </h2>
        <span className="rounded-full bg-sky-50 px-2.5 py-0.5 text-xs font-semibold text-sky-700">
          {matches.length} match{matches.length === 1 ? '' : 'es'}
        </span>
      </div>

      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <label className="block text-xs font-medium text-slate-600">
            Min people
            <input
              type="number"
              min={1}
              value={criteria.minCapacity ?? ''}
              onChange={(e) =>
                onCriteriaChange({
                  ...criteria,
                  minCapacity: e.target.value ? Number(e.target.value) : undefined,
                })
              }
              placeholder="Any"
              className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-200"
            />
          </label>
          <label className="block text-xs font-medium text-slate-600">
            Floor
            <select
              value={criteria.floor ?? ''}
              onChange={(e) =>
                onCriteriaChange({
                  ...criteria,
                  floor: e.target.value ? Number(e.target.value) : undefined,
                })
              }
              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-200"
            >
              <option value="">Any</option>
              {FLOORS.map((f) => (
                <option key={f} value={f}>
                  Floor {f}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="flex flex-wrap gap-2">
          {(['projector', 'whiteboard', 'videoCall', 'computers'] as const).map((key) => {
            const active = criteria.requiredEquipment?.[key] ?? false;
            return (
              <button
                key={key}
                type="button"
                onClick={() => toggleEquipment(key)}
                className={`rounded-full px-3 py-1 text-xs font-medium transition ${
                  active
                    ? 'bg-sky-600 text-white ring-1 ring-sky-600'
                    : 'bg-slate-100 text-slate-600 ring-1 ring-slate-200 hover:bg-slate-200'
                }`}
              >
                {key === 'videoCall' ? 'Video call' : key.charAt(0).toUpperCase() + key.slice(1)}
              </button>
            );
          })}
        </div>

        <label className="flex items-center gap-2 text-xs font-medium text-slate-600">
          <input
            type="checkbox"
            checked={criteria.excludeBlocked ?? false}
            onChange={(e) =>
              onCriteriaChange({ ...criteria, excludeBlocked: e.target.checked })
            }
            className="h-4 w-4 rounded border-slate-300 text-sky-600 focus:ring-sky-200"
          />
          Hide blocked rooms
        </label>
      </div>
    </section>
  );
}

/** Build an availability slot from text inputs, or undefined if not parseable. */
export function slotFromText(start: string, end: string): { start: number; end: number } | undefined {
  const s = parseTimeOfDay(start);
  const e = parseTimeOfDay(end);
  if (s === null || e === null || s >= e) return undefined;
  return { start: s, end: e };
}
