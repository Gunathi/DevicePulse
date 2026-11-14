import { ShieldCheck } from 'lucide-react';

export function PrivacyBadge({ compact = false }: { compact?: boolean }) {
  return (
    <div
      className={`inline-flex items-center gap-2 rounded-full border border-emerald-500/25 bg-emerald-500/10 text-emerald-300 ${
        compact ? 'px-2.5 py-1 text-[11px]' : 'px-3.5 py-1.5 text-xs'
      } font-medium`}
    >
      <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
      <span>
        100% Local Browser Check — Video &amp; Audio Never Leave Your Device
      </span>
    </div>
  );
}

