export interface MetricTileProps {
  label: string;
  value: string;
  subtext?: string;
  status?: 'ok' | 'warn' | 'fail' | 'neutral';
}

const VALUE_COLOR = {
  ok: 'text-emerald-400',
  warn: 'text-amber-400',
  fail: 'text-rose-400',
  neutral: 'text-zinc-100',
};

export function MetricTile({
  label,
  value,
  subtext,
  status = 'neutral',
}: MetricTileProps) {
  return (
    <div className="rounded-xl border border-zinc-800 bg-zinc-900/80 p-3">
      <div className="text-[11px] font-medium tracking-wide text-zinc-400 uppercase">
        {label}
      </div>
      <div className={`mt-1 font-mono text-lg font-bold tracking-tight ${VALUE_COLOR[status]}`}>
        {value}
      </div>
      {subtext && <div className="mt-0.5 truncate text-[11px] text-zinc-500">{subtext}</div>}
    </div>
  );
}

