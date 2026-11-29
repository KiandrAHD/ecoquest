import { useEffect, useRef, type ReactNode } from "react";
import {
  FULLSCREEN_EVENTS,
  registerStage,
  resolveFullscreenElement,
  syncFullscreenState,
  useFullscreenStage,
} from "@/features/game-ui/fullscreenStage";

interface GameplayStageProps {
  className?: string;
  /** Extra classes applied only while fullscreen (drops rounded corners/size caps). */
  fullscreenClassName?: string;
  /** Accessible name for the stage region. */
  label?: string;
  children: ReactNode;
}

/**
 * Fullscreen-capable gameplay stage.
 *
 * Renders the single root element that owns the Phaser canvas and every React
 * overlay. The Fullscreen API is applied to *this* element (see
 * {@link registerStage}), so the HUD, controller and interact button stay visible
 * while fullscreen — doing fullscreen on the canvas wrapper alone is what used to
 * hide them. Unmounting the stage exits fullscreen if it still owns it, so a
 * route change can never trap the browser in a fullscreen element that is gone.
 */
export function GameplayStage({ className = "", fullscreenClassName = "", label, children }: GameplayStageProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const { isFullscreen } = useFullscreenStage();

  useEffect(() => {
    const element = rootRef.current;
    registerStage(element);
    const sync = (): void => syncFullscreenState();
    for (const name of FULLSCREEN_EVENTS) document.addEventListener(name, sync);
    sync();
    return () => {
      for (const name of FULLSCREEN_EVENTS) document.removeEventListener(name, sync);
      if (
        resolveFullscreenElement() === element &&
        typeof document.exitFullscreen === "function"
      ) {
        void document.exitFullscreen().catch(() => undefined);
      }
      registerStage(null);
    };
  }, []);

  return (
    <div
      ref={rootRef}
      data-testid="gameplay-stage"
      data-fullscreen={isFullscreen ? "true" : "false"}
      role="region"
      aria-label={label}
      className={`relative ${className} ${isFullscreen ? `fixed inset-0 z-40 bg-forest-dark ${fullscreenClassName}` : ""}`}
    >
      {children}
    </div>
  );
}
