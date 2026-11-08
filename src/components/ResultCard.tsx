import { AlertTriangle, CheckCircle2 } from 'lucide-react';
import type { CheckResult } from '@/lib/roomData';

export default function ResultCard({ result }: { result: CheckResult }) {
  const available = result.verdict === 'available';
  return (
    <section
      role="status"
      aria-live="polite"
      className={`mt-5 rounded-2xl p-5 shadow-sm ring-1 transition sm:p-6 ${
        available ? 'bg-emerald-50 ring-emerald-200' : 'bg-red-50 ring-red-200'
      }`}
    >
      <div className="flex items-center gap-3">
        {available ? (
          <CheckCircle2 className="h-6 w-6 text-emerald-600" />
        ) : (
          <AlertTriangle className="h-6 w-6 text-red-600" />
        )}
        <div>
          <p className={`text-lg font-bold ${available ? 'text-emerald-700' : 'text-red-700'}`}>
            {available ? 'Available' : 'Unavailable'}
          </p>
          <p className={`text-sm ${available ? 'text-emerald-700/80' : 'text-red-700/80'}`}>
            {available
              ? 'This time slot is free. Existing bookings were not modified.'
              : 'This time slot cannot be booked. See the reasons below.'}
          </p>
        </div>
      </div>
      {!available && result.reasons.length > 0 && (
        <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-red-700">
          {result.reasons.map((r, i) => (
            <li key={i}>{r}</li>
          ))}
        </ul>
      )}
    </section>
  );
}
