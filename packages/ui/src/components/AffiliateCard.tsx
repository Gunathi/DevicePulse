import { ArrowUpRight, Wrench } from 'lucide-react';
import { getAffiliateProduct, type AffiliateTriggerKey } from '@devicepulse/diagnostic-core';

export interface AffiliateCardProps {
  trigger?: AffiliateTriggerKey;
  compact?: boolean;
}

export function AffiliateCard({ trigger, compact = false }: AffiliateCardProps) {
  const product = getAffiliateProduct(trigger);
  if (!product) return null;

  return (
    <div
      className={`rounded-xl border border-amber-500/30 bg-zinc-900/90 ${
        compact ? 'p-3' : 'p-4'
      } shadow-lg shadow-black/20`}
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1 rounded-md bg-amber-500/15 px-2 py-0.5 text-[11px] font-semibold text-amber-300">
              <Wrench className="h-3 w-3" />
              Recommended Hardware Fix
            </span>
            <span className="text-xs text-zinc-400">{product.category}</span>
          </div>
          <h4 className="text-sm font-semibold text-zinc-100">
            {product.title}{' '}
            <span className="font-normal text-zinc-400">({product.priceEstimate})</span>
          </h4>
          {!compact && (
            <p className="text-xs leading-relaxed text-zinc-400">{product.problemSolved}</p>
          )}
        </div>

        <div className="flex shrink-0 flex-col items-start gap-1.5 sm:items-end">
          <a
            href={product.url}
            target="_blank"
            rel="noopener noreferrer sponsored"
            className="inline-flex items-center gap-1.5 rounded-lg bg-amber-400 px-3.5 py-2 text-xs font-semibold text-zinc-950 transition hover:bg-amber-300"
          >
            <span>{product.ctaLabel}</span>
            <ArrowUpRight className="h-3.5 w-3.5" />
          </a>
          {product.alternateTitle && product.alternateUrl && !compact && (
            <a
              href={product.alternateUrl}
              target="_blank"
              rel="noopener noreferrer sponsored"
              className="text-[11px] text-zinc-400 underline decoration-zinc-700 underline-offset-2 hover:text-zinc-200"
            >
              Or try: {product.alternateTitle}
            </a>
          )}
        </div>
      </div>

      <p className="mt-2.5 border-t border-zinc-800/80 pt-2 text-[10px] text-zinc-500">
        Affiliate disclosure: As an Amazon Associate, DevicePulse earns from qualifying purchases.
      </p>
    </div>
  );
}

