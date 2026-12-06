import type { ReactNode } from "react";

interface IconProps {
  className?: string;
}

/** Shared stroke icon set used by the game HUD and dialogs. */
const BASE = "h-5 w-5";

function Svg({ className, children }: IconProps & { children: ReactNode }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className ?? BASE}
      aria-hidden="true"
    >
      {children}
    </svg>
  );
}

export function SettingsIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <circle cx="12" cy="12" r="3" />
      <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
    </Svg>
  );
}

export function JournalIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
      <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
    </Svg>
  );
}

export function QuizIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M8 3h8a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z" />
      <path d="M9 8h6M9 12h6M9 16h3" />
    </Svg>
  );
}

export function MusicIcon({ muted, ...props }: IconProps & { muted?: boolean }) {
  return (
    <Svg {...props}>
      <path d="M9 18V5l10-2v13" />
      <circle cx="6" cy="18" r="3" />
      <circle cx="16" cy="16" r="3" />
      {muted ? <path d="M3 3l18 18" /> : null}
    </Svg>
  );
}

export function PauseIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M9 5v14M15 5v14" />
    </Svg>
  );
}

export function ChevronDownIcon({ open, ...props }: IconProps & { open?: boolean }) {
  return (
    <Svg {...props}>
      <path d={open ? "m6 15 6-6 6 6" : "m6 9 6 6 6-6"} />
    </Svg>
  );
}

export function ArrowLeftIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M19 12H5M12 19l-7-7 7-7" />
    </Svg>
  );
}

/** Enter/exit fullscreen. `active` switches to the "exit" glyph. */
export function FullscreenIcon({ active, ...props }: IconProps & { active?: boolean }) {
  return (
    <Svg {...props}>
      {active ? (
        <path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5" />
      ) : (
        <path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" />
      )}
    </Svg>
  );
}

/** Virtual controller shortcut. */
export function GamepadIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M7 9h10a4 4 0 0 1 3.9 4.9l-.6 2.6A2.6 2.6 0 0 1 15.4 18l-1-2H9.6l-1 2a2.6 2.6 0 0 1-4.9-1.5l-.6-2.6A4 4 0 0 1 7 9Z" />
      <path d="M8.5 12v2.5M7.25 13.25h2.5M16 12.6h.01M18 14.2h.01" />
    </Svg>
  );
}

/** Interaction cue used by the on-screen interact button. */
export function InteractIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M9 11V5.5a1.5 1.5 0 0 1 3 0V11" />
      <path d="M12 11V7a1.5 1.5 0 0 1 3 0v4" />
      <path d="M15 11.5V9a1.5 1.5 0 0 1 3 0v5.5a5 5 0 0 1-5 5h-1.6a4 4 0 0 1-2.9-1.2L6 15.6a1.6 1.6 0 0 1 2.3-2.2L9 14.2" />
    </Svg>
  );
}

/** Objective / target marker. */
export function TargetIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <circle cx="12" cy="12" r="8" />
      <circle cx="12" cy="12" r="3" />
      <path d="M12 2v3M12 19v3M2 12h3M19 12h3" />
    </Svg>
  );
}

/** Contextual help / hint cue. */
export function InfoIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 11v5M12 8h.01" />
    </Svg>
  );
}

/** Compass / guidance marker. */
export function CompassIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <circle cx="12" cy="12" r="9" />
      <path d="m15.5 8.5-2 5-5 2 2-5z" />
    </Svg>
  );
}

/** Balance scale — the city decision entry point. */
export function ScaleIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M12 3v18M8 21h8M12 6H5l-3 6a3 3 0 0 0 6 0Z" />
      <path d="M12 6h7l3 6a3 3 0 0 1-6 0Z" />
    </Svg>
  );
}

/** Checkmark used by completed discovery rows. */
export function CheckIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="m5 13 4 4L19 7" />
    </Svg>
  );
}

/** Chevron used by expandable rows. */
export function ChevronRightIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="m9 6 6 6-6 6" />
    </Svg>
  );
}