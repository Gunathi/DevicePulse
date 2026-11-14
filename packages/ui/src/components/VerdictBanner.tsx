import { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  CheckCircle2,
  Info,
  Wrench,
  X,
  XCircle,
} from 'lucide-react';
import { getAffiliateProduct, type VerdictResult } from '@devicepulse/diagnostic-core';

export interface VerdictBannerProps {
  verdict: VerdictResult;
  compact?: boolean;
}

const STATUS_STYLES = {
  pass: {
    container: 'border-emerald-500/35 bg-emerald-950/40 text-emerald-100',
    badge: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30',
    icon: CheckCircle2,
    iconColor: 'text-emerald-400',
    label: 'PASS',
  },
  warn: {
    container: 'border-amber-500/40 bg-amber-950/35 text-amber-50',
    badge: 'bg-amber-500/20 text-amber-300 border-amber-500/30',
    icon: AlertTriangle,
    iconColor: 'text-amber-400',
    label: 'ATTENTION',
  },
  fail: {
    container: 'border-rose-500/40 bg-rose-950/40 text-rose-50',
    badge: 'bg-rose-500/20 text-rose-300 border-rose-500/30',
    icon: XCircle,
    iconColor: 'text-rose-400',
    label: 'ISSUE DETECTED',
  },
  info: {
    container: 'border-zinc-700/70 bg-zinc-900/90 text-zinc-100',
    badge: 'bg-zinc-800 text-zinc-300 border-zinc-700',
    icon: Info,
    iconColor: 'text-sky-400',
    label: 'READY',
  },
} as const;

/**
 * Prevents live metric boundary jitter (e.g. 15fps <-> 16fps) from flashing the
 * verdict banner and shifting layout every 500ms. State transitions between
 * `pass` and `warn` require a 2s dwell window; `idle`/`info`/`fail` apply immediately.
 */
function useStableVerdict(verdict: VerdictResult): VerdictResult {
  const [displayed, setDisplayed] = useState<VerdictResult>(verdict);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }

    const isVolatileFlip =
      (displayed.status === 'pass' && verdict.status === 'warn') ||
      (displayed.status === 'warn' && verdict.status === 'pass') ||
      (displayed.status === 'warn' &&
        verdict.status === 'warn' &&
        displayed.code !== verdict.code);

    if (!isVolatileFlip || displayed.code === verdict.code) {
      setDisplayed(verdict);
      return;
    }

    timerRef.current = setTimeout(() => {
      setDisplayed(verdict);
      timerRef.current = null;
    }, 2000);

    return () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
        timerRef.current = null;
      }
    };
  }, [verdict, displayed.code, displayed.status]);

  return displayed;
}

export function VerdictBanner({ verdict, compact = false }: VerdictBannerProps) {
  const stableVerdict = useStableVerdict(verdict);
  const [dismissedTrigger, setDismissedTrigger] = useState<string | null>(null);
  const style = STATUS_STYLES[stableVerdict.status];
  const Icon = style.icon;

  const product =
    stableVerdict.affiliateTrigger && stableVerdict.affiliateTrigger !== dismissedTrigger
      ? getAffiliateProduct(stableVerdict.affiliateTrigger)
      : null;

  return (
    <div
      role="status"
      aria-live="polite"
      className={`rounded-2xl border transition-colors ${style.container} ${
        compact ? 'p-3.5' : 'p-4 sm:p-5'
      }`}
    >
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-start gap-3 min-w-0">
          <Icon className={`mt-0.5 h-5 w-5 shrink-0 ${style.iconColor}`} />
          <div className="min-w-0 flex-1 space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[10px] font-bold tracking-wider uppercase ${style.badge}`}
              >
                {style.label}
              </span>
              <span className="font-mono text-[11px] text-zinc-400">{stableVerdict.code}</span>
            </div>
            <p
              className={`font-semibold tracking-tight ${
                compact ? 'text-sm leading-snug' : 'text-base sm:text-lg leading-snug'
              }`}
            >
              {stableVerdict.headline}
            </p>
            <p className={`text-zinc-300/90 ${compact ? 'text-xs' : 'text-sm'}`}>
              {stableVerdict.recommendation}
            </p>
          </div>
        </div>

        {product && (
          <div className="flex shrink-0 items-center gap-2 rounded-xl border border-amber-500/35 bg-zinc-950/75 px-3 py-2">
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 text-[10px] font-semibold text-amber-300 uppercase tracking-wide">
                <Wrench className="h-3 w-3 shrink-0" />
                <span>Recommended Fix · {product.priceEstimate}</span>
              </div>
              <div className="truncate text-xs font-semibold text-zinc-100 max-w-[220px]">
                {product.title}
              </div>
              <div className="text-[9px] text-zinc-500">Amazon Associate link</div>
            </div>
            <a
              href={product.url}
              target="_blank"
              rel="noopener noreferrer sponsored"
              className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-amber-400 px-2.5 py-1.5 text-xs font-semibold text-zinc-950 transition hover:bg-amber-300"
            >
              <span>{product.ctaLabel}</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </a>
            <button
              type="button"
              aria-label="Dismiss hardware recommendation"
              onClick={() => setDismissedTrigger(product.key)}
              className="rounded-md p-1 text-zinc-400 hover:bg-zinc-800 hover:text-zinc-200 cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
