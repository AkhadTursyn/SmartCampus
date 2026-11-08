import type { ReactNode } from 'react';

export default function RoomTag({ icon, children }: { icon?: ReactNode; children: ReactNode }) {
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 font-medium text-slate-600">
      {icon}
      {children}
    </span>
  );
}
