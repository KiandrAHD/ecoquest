import { Component, type ErrorInfo, type ReactNode } from "react";

interface StoryErrorBoundaryProps {
  children: ReactNode;
  /** Return to the main menu without reloading the page. */
  onReturnToMenu: () => void;
}

interface StoryErrorBoundaryState {
  error: Error | null;
}

/**
 * Focused error boundary for Story Mode.
 *
 * The finale previously white-screened the whole tree when a child render threw.
 * This boundary contains the failure, shows a recoverable message, and offers a
 * retry (re-render) or a return to the menu. It never auto-reloads the page and
 * never swallows the error silently — it is logged for diagnostics.
 */
export class StoryErrorBoundary extends Component<StoryErrorBoundaryProps, StoryErrorBoundaryState> {
  state: StoryErrorBoundaryState = { error: null };

  static getDerivedStateFromError(error: Error): StoryErrorBoundaryState {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error("Story Mode crashed", error, info.componentStack);
  }

  private retry = (): void => {
    this.setState({ error: null });
  };

  render(): ReactNode {
    const { error } = this.state;
    if (!error) return this.props.children;

    return (
      <main className="relative flex h-[100dvh] flex-col items-center justify-center overflow-hidden bg-cream px-4">
        <section
          aria-label="Terjadi kesalahan pada Story Mode"
          className="w-full max-w-md rounded-card border border-border bg-paper p-6 text-center shadow-card sm:p-8"
        >
          <p className="font-body text-xs font-extrabold uppercase tracking-[0.18em] text-market">
            Story Mode · Kendala
          </p>
          <h2 className="mt-3 font-display text-2xl font-bold text-ink">Petualangan terganggu sebentar</h2>
          <p className="mt-3 font-body text-sm leading-relaxed text-muted">
            Terjadi kesalahan saat memuat cerita. Progresmu tetap tersimpan. Coba lanjutkan, atau kembali ke menu
            utama.
          </p>
          <div className="mt-6 grid gap-2">
            <button
              type="button"
              onClick={this.retry}
              className="min-h-11 rounded-full bg-leaf px-5 py-2.5 font-body font-bold text-white focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-leaf"
            >
              Coba lagi
            </button>
            <button
              type="button"
              onClick={this.props.onReturnToMenu}
              className="min-h-11 rounded-full border border-border px-5 py-2.5 font-body font-bold text-ink focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-leaf"
            >
              Kembali ke Menu
            </button>
          </div>
        </section>
      </main>
    );
  }
}
