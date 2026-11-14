import { usePlatform } from '../context/PlatformContext';

export interface AdSlotProps {
  format: '300x250' | '728x90';
  slotLabel?: string;
}

/**
 * Environment Adapter Pattern:
 * Renders reserved fixed-dimension ad containers ONLY on the Web app (zero CLS),
 * and returns null inside the Chrome/Edge Manifest V3 extension per Web Store policy.
 */
export function AdSlot({ format, slotLabel = 'Sponsored' }: AdSlotProps) {
  const { isExtension } = usePlatform();
  if (isExtension) return null;

  const isRect = format === '300x250';

  return (
    <aside
      aria-label="Advertisement"
      className={`flex flex-col items-center justify-center rounded-xl border border-zinc-800/80 bg-zinc-900/50 text-center ${
        isRect
          ? 'mx-auto h-[250px] w-[300px]'
          : 'mx-auto min-h-[90px] w-full max-w-[728px]'
      }`}
    >
      <span className="text-[10px] font-semibold tracking-widest text-zinc-500 uppercase">
        {slotLabel} · {format}
      </span>
      <p className="mt-1 px-4 text-xs text-zinc-600">
        Reserved AdSense Container (Zero CLS)
      </p>
    </aside>
  );
}

