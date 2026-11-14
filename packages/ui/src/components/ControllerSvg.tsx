import type { ControllerLayout, GamepadButtonState } from '@devicepulse/diagnostic-core';

export interface ControllerSvgProps {
  layout: ControllerLayout;
  buttons: GamepadButtonState[];
  axes: number[];
}

const LAYOUT_LABELS: Record<
  ControllerLayout,
  { south: string; east: string; west: string; north: string; title: string }
> = {
  xbox: { south: 'A', east: 'B', west: 'X', north: 'Y', title: 'Xbox Layout' },
  playstation: { south: '✕', east: '○', west: '□', north: '△', title: 'DualSense / PlayStation' },
  switch: { south: 'B', east: 'A', west: 'Y', north: 'X', title: 'Switch Pro Layout' },
  generic: { south: '1', east: '2', west: '3', north: '4', title: 'Standard Gamepad' },
};

export function ControllerSvg({ layout, buttons, axes }: ControllerSvgProps) {
  const labels = LAYOUT_LABELS[layout];
  const isPressed = (idx: number) => Boolean(buttons[idx]?.pressed);
  const triggerVal = (idx: number) => buttons[idx]?.value ?? 0;

  const lx = (axes[0] ?? 0) * 14;
  const ly = (axes[1] ?? 0) * 14;
  const rx = (axes[2] ?? 0) * 14;
  const ry = (axes[3] ?? 0) * 14;

  // Xbox puts D-pad low & Left Stick high; PlayStation puts both sticks symmetric at bottom
  const isSymmetric = layout === 'playstation';

  return (
    <div className="flex flex-col items-center">
      <div className="mb-2 text-[11px] font-mono uppercase tracking-wider text-zinc-400">
        {labels.title}
      </div>
      <svg
        viewBox="0 0 420 260"
        className="w-full max-w-[390px] select-none"
        role="img"
        aria-label="Live controller button and stick visualizer"
      >
        {/* Triggers L2/R2 */}
        <rect
          x="66"
          y="16"
          width="56"
          height="18"
          rx="6"
          fill={triggerVal(6) > 0.05 ? '#10B981' : '#27272A'}
          fillOpacity={0.25 + triggerVal(6) * 0.75}
          stroke={isPressed(6) ? '#34D399' : '#3F3F46'}
          strokeWidth="1.5"
        />
        <text x="94" y="29" textAnchor="middle" fill="#D4D4D8" fontSize="10" fontFamily="monospace">
          L2 {Math.round(triggerVal(6) * 100)}%
        </text>

        <rect
          x="298"
          y="16"
          width="56"
          height="18"
          rx="6"
          fill={triggerVal(7) > 0.05 ? '#10B981' : '#27272A'}
          fillOpacity={0.25 + triggerVal(7) * 0.75}
          stroke={isPressed(7) ? '#34D399' : '#3F3F46'}
          strokeWidth="1.5"
        />
        <text x="326" y="29" textAnchor="middle" fill="#D4D4D8" fontSize="10" fontFamily="monospace">
          R2 {Math.round(triggerVal(7) * 100)}%
        </text>

        {/* Bumpers L1/R1 */}
        <rect
          x="62"
          y="40"
          width="66"
          height="16"
          rx="7"
          fill={isPressed(4) ? '#10B981' : '#18181B'}
          stroke={isPressed(4) ? '#34D399' : '#52525B'}
          strokeWidth="1.5"
        />
        <text x="95" y="51" textAnchor="middle" fill={isPressed(4) ? '#09090B' : '#A1A1AA'} fontSize="10" fontWeight="bold">
          LB / L1
        </text>

        <rect
          x="292"
          y="40"
          width="66"
          height="16"
          rx="7"
          fill={isPressed(5) ? '#10B981' : '#18181B'}
          stroke={isPressed(5) ? '#34D399' : '#52525B'}
          strokeWidth="1.5"
        />
        <text x="325" y="51" textAnchor="middle" fill={isPressed(5) ? '#09090B' : '#A1A1AA'} fontSize="10" fontWeight="bold">
          RB / R1
        </text>

        {/* Controller Shell */}
        <path
          d="M 85 62 C 55 62, 34 95, 28 158 C 23 205, 44 236, 70 232 C 94 228, 108 188, 128 178 L 292 178 C 312 188, 326 228, 350 232 C 376 236, 397 205, 392 158 C 386 95, 365 62, 335 62 Z"
          fill="#18181B"
          stroke="#3F3F46"
          strokeWidth="2.5"
        />

        {/* Menu / Share / Home */}
        <circle
          cx="175"
          cy="106"
          r="7"
          fill={isPressed(8) ? '#10B981' : '#27272A'}
          stroke="#52525B"
        />
        <circle
          cx="245"
          cy="106"
          r="7"
          fill={isPressed(9) ? '#10B981' : '#27272A'}
          stroke="#52525B"
        />
        <circle
          cx="210"
          cy="112"
          r="11"
          fill={isPressed(16) ? '#10B981' : '#27272A'}
          stroke="#52525B"
          strokeWidth="1.5"
        />

        {/* D-Pad (12:Up, 13:Down, 14:Left, 15:Right) */}
        <g transform={isSymmetric ? 'translate(102, 114)' : 'translate(148, 156)'}>
          <rect
            x="-9"
            y="-25"
            width="18"
            height="16"
            rx="3"
            fill={isPressed(12) ? '#10B981' : '#27272A'}
            stroke="#52525B"
          />
          <rect
            x="-9"
            y="9"
            width="18"
            height="16"
            rx="3"
            fill={isPressed(13) ? '#10B981' : '#27272A'}
            stroke="#52525B"
          />
          <rect
            x="-25"
            y="-9"
            width="16"
            height="18"
            rx="3"
            fill={isPressed(14) ? '#10B981' : '#27272A'}
            stroke="#52525B"
          />
          <rect
            x="9"
            y="-9"
            width="16"
            height="18"
            rx="3"
            fill={isPressed(15) ? '#10B981' : '#27272A'}
            stroke="#52525B"
          />
          <rect x="-9" y="-9" width="18" height="18" fill="#27272A" />
        </g>

        {/* Left Stick (L3 = button 10) */}
        <g transform={isSymmetric ? 'translate(154, 156)' : 'translate(102, 114)'}>
          <circle cx="0" cy="0" r="24" fill="#09090B" stroke="#3F3F46" strokeWidth="1.5" />
          <circle
            cx={lx}
            cy={ly}
            r="14"
            fill={isPressed(10) ? '#10B981' : '#27272A'}
            stroke={isPressed(10) ? '#34D399' : '#71717A'}
            strokeWidth="2"
          />
          <text x="0" y="36" textAnchor="middle" fill="#71717A" fontSize="9" fontFamily="monospace">
            L-STICK
          </text>
        </g>

        {/* Right Stick (R3 = button 11) */}
        <g transform="translate(266, 156)">
          <circle cx="0" cy="0" r="24" fill="#09090B" stroke="#3F3F46" strokeWidth="1.5" />
          <circle
            cx={rx}
            cy={ry}
            r="14"
            fill={isPressed(11) ? '#10B981' : '#27272A'}
            stroke={isPressed(11) ? '#34D399' : '#71717A'}
            strokeWidth="2"
          />
          <text x="0" y="36" textAnchor="middle" fill="#71717A" fontSize="9" fontFamily="monospace">
            R-STICK
          </text>
        </g>

        {/* Face Buttons (0:South, 1:East, 2:West, 3:North) */}
        <g transform="translate(318, 114)">
          <circle
            cx="0"
            cy="-20"
            r="12"
            fill={isPressed(3) ? '#10B981' : '#27272A'}
            stroke="#52525B"
            strokeWidth="1.5"
          />
          <text x="0" y="-16" textAnchor="middle" fill={isPressed(3) ? '#09090B' : '#E4E4E7'} fontSize="11" fontWeight="bold">
            {labels.north}
          </text>

          <circle
            cx="0"
            cy="20"
            r="12"
            fill={isPressed(0) ? '#10B981' : '#27272A'}
            stroke="#52525B"
            strokeWidth="1.5"
          />
          <text x="0" y="24" textAnchor="middle" fill={isPressed(0) ? '#09090B' : '#E4E4E7'} fontSize="11" fontWeight="bold">
            {labels.south}
          </text>

          <circle
            cx="-20"
            cy="0"
            r="12"
            fill={isPressed(2) ? '#10B981' : '#27272A'}
            stroke="#52525B"
            strokeWidth="1.5"
          />
          <text x="-20" y="4" textAnchor="middle" fill={isPressed(2) ? '#09090B' : '#E4E4E7'} fontSize="11" fontWeight="bold">
            {labels.west}
          </text>

          <circle
            cx="20"
            cy="0"
            r="12"
            fill={isPressed(1) ? '#10B981' : '#27272A'}
            stroke="#52525B"
            strokeWidth="1.5"
          />
          <text x="20" y="4" textAnchor="middle" fill={isPressed(1) ? '#09090B' : '#E4E4E7'} fontSize="11" fontWeight="bold">
            {labels.east}
          </text>
        </g>
      </svg>
    </div>
  );
}

