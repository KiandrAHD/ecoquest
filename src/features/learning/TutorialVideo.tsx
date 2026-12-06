import { useMemo, useRef, useState } from "react";
import { PrimaryButton } from "@/components/ui/PrimaryButton";
import { SecondaryButton } from "@/components/ui/SecondaryButton";
import {
  TUTORIAL_CHAPTERS,
  TUTORIAL_VIDEO,
  type TutorialChapter,
} from "@/data/tutorialContent";

interface TutorialVideoProps {
  /** Starts interactive fallback / video player. Parent owns route navigation. */
  onStartTutorial: () => void;
}

function Illustration({ chapter }: { chapter: TutorialChapter }) {
  const text = {
    welcome: "ECO",
    move: "W A S D",
    interact: "E",
    objective: "➜",
    minigame: "?",
    decision: "✓",
  }[chapter.illustration];
  return (
    <div
      aria-hidden="true"
      className="grid aspect-video place-items-center rounded-panel border border-forest/15 bg-[linear-gradient(135deg,#e7f1df,#e3f4fb)] p-5 shadow-inner"
    >
      <div className="grid h-24 w-24 place-items-center rounded-full border-4 border-paper bg-forest text-center font-display text-2xl font-bold leading-tight text-paper shadow-lg sm:h-32 sm:w-32 sm:text-3xl">
        {text}
      </div>
    </div>
  );
}

/**
 * Lazy-loaded video/fallback surface.
 *
 * No video exists in this repository. Until an approved recording is added,
 * rendering the storyboard fallback is intentional and explicitly labelled. The
 * real player remains ready for the configured source, uses `preload="none"`,
 * never autoplays, and includes native play/pause, progress, mute, subtitles,
 * fullscreen, loading/error, replay, and responsive sizing.
 */
export function TutorialVideo({ onStartTutorial }: TutorialVideoProps) {
  const [chapterIndex, setChapterIndex] = useState(0);
  const [videoError, setVideoError] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const chapter = TUTORIAL_CHAPTERS[chapterIndex];
  const hasVideo = TUTORIAL_VIDEO.available && TUTORIAL_VIDEO.sources.length > 0;
  const videoLabel = useMemo(
    () => `${chapter.number}. ${chapter.title}`,
    [chapter.number, chapter.title],
  );

  const replay = (): void => {
    setVideoError(false);
    if (hasVideo && videoRef.current) {
      videoRef.current.currentTime = 0;
      void videoRef.current.play().catch(() => undefined);
      return;
    }
    setChapterIndex(0);
  };

  if (hasVideo && !videoError) {
    return (
      <section aria-label="Video cara bermain" className="space-y-4">
        <video
          ref={videoRef}
          className="aspect-video w-full rounded-panel bg-ink shadow-sm"
          controls
          preload="none"
          poster={TUTORIAL_VIDEO.poster}
          onError={() => setVideoError(true)}
          aria-label="Video tutorial EcoQuest dengan subtitle Bahasa Indonesia"
        >
          {TUTORIAL_VIDEO.sources.map((source) => <source key={source.src} {...source} />)}
          {TUTORIAL_VIDEO.subtitleTracks.map((track) => (
            <track key={track.src} kind="subtitles" {...track} />
          ))}
          Browser ini tidak mendukung pemutar video. Gunakan tutorial interaktif di bawah.
        </video>
        <div className="flex flex-wrap gap-2">
          <SecondaryButton variant="outline" onClick={replay}>Ulangi video</SecondaryButton>
          <PrimaryButton onClick={onStartTutorial}>Coba kontrol langsung <span aria-hidden="true">→</span></PrimaryButton>
        </div>
      </section>
    );
  }

  return (
    <section aria-label="Tutorial visual interaktif" className="space-y-4">
      <div className="rounded-card border border-border bg-paper p-4 sm:p-5">
        <p className="rounded-badge bg-yellow-soft px-2 py-1 font-body text-xs font-bold text-market">
          Tutorial visual interaktif
        </p>
        <p className="mt-2 font-body text-sm leading-relaxed text-muted">
          Rekaman video belum tersedia di build ini. Gunakan panduan visual ini, lalu coba kontrol langsung di dunia game.
        </p>
        <div className="mt-4 grid gap-4 lg:grid-cols-[minmax(0,1fr)_13rem]">
          <Illustration chapter={chapter} />
          <div>
            <p className="font-body text-xs font-extrabold tracking-[0.12em] text-leaf">{videoLabel}</p>
            <h3 className="mt-1 font-display text-2xl font-bold text-ink">{chapter.title}</h3>
            <p className="mt-2 font-body text-sm leading-relaxed text-ink">{chapter.narration}</p>
            <ul className="mt-3 space-y-2 font-body text-sm text-muted">
              {chapter.points.map((point) => <li key={point} className="flex gap-2"><span aria-hidden="true" className="font-bold text-leaf">✓</span><span>{point}</span></li>)}
            </ul>
          </div>
        </div>
      </div>

      <nav aria-label="Bagian tutorial" className="flex flex-wrap gap-2">
        {TUTORIAL_CHAPTERS.map((item, index) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setChapterIndex(index)}
            aria-current={index === chapterIndex ? "step" : undefined}
            className={`min-h-11 rounded-control border px-3 font-body text-sm font-bold focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-forest ${
              index === chapterIndex ? "border-forest bg-mint text-forest" : "border-border bg-paper text-muted hover:bg-mint"
            }`}
          >
            {item.number}
          </button>
        ))}
      </nav>

      <div className="flex flex-wrap justify-between gap-2">
        <SecondaryButton
          variant="outline"
          disabled={chapterIndex === 0}
          onClick={() => setChapterIndex((value) => Math.max(0, value - 1))}
        >
          Sebelumnya
        </SecondaryButton>
        {chapterIndex < TUTORIAL_CHAPTERS.length - 1 ? (
          <PrimaryButton onClick={() => setChapterIndex((value) => Math.min(TUTORIAL_CHAPTERS.length - 1, value + 1))}>
            Lanjut <span aria-hidden="true">→</span>
          </PrimaryButton>
        ) : (
          <PrimaryButton onClick={onStartTutorial}>Coba kontrol langsung <span aria-hidden="true">→</span></PrimaryButton>
        )}
      </div>
    </section>
  );
}
