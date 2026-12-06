# Phase 8 — Video Tutorial Specification (recording brief)

> Status: **SPEC ONLY.** No recorded footage exists in this repository. The app
> ships a real `<video>` player and an interactive visual fallback, and
> `TUTORIAL_VIDEO.available` is `false` so nothing claims a file that is not there.

## Why this document exists

Deliverable 2 of Phase 8 requires a video tutorial **or** an honest fallback plus
a specification. `public/` contains only `favicon.svg`, `assets/branding/ecoquest-logo.png`,
and `assets/branding/eco-mascot.png`. There is no `.mp4`, `.webm`, `.vtt`, or poster
image, and none may be invented.

## Current behaviour in the app

| Condition | Rendering |
|---|---|
| `TUTORIAL_VIDEO.available === false` (today) | Six-chapter interactive storyboard with `Ilustrasi` panel, narration, bullet points, chapter nav, and "Coba kontrol langsung". |
| `available === true` | Native `<video controls preload="none" poster>` with WebVTT subtitles, replay, and a link to the hands-on tutorial. |
| Video element error | Falls back to the storyboard (never a broken player). |

Implementation: `src/data/tutorialContent.ts`, `src/features/learning/TutorialVideo.tsx`
(lazy chunk, 3.98 kB, excluded from the initial bundle).

## Delivery checklist (when footage is approved)

1. Record at 1920×1080, 30 fps, H.264 MP4 + VP9 WebM.
2. Duration 45–60 s (config `targetDurationSeconds: [45, 60]`).
3. Bahasa Indonesia voice-over; on-screen text matches the narration.
4. Burn no permanent subtitles; ship a separate `.vtt` track (`srcLang="id"`).
5. Export a 1280×720 poster JPEG at ~150 kB.
6. Place files:
   - `public/assets/video/ecoquest-cara-bermain.webm`
   - `public/assets/video/ecoquest-cara-bermain.mp4`
   - `public/assets/video/ecoquest-cara-bermain-id.vtt`
   - `public/assets/video/ecoquest-cara-bermain-poster.jpg`
7. Flip `TUTORIAL_VIDEO.available` to `true`. No component change needed.
8. Verify: `preload="none"` keeps the initial bundle unchanged; subtitles toggle;
   the fallback still renders if the file 404s.

## Storyboard (must match the shipped chapters)

| # | Chapter | Shot list | Narration anchor |
|---|---|---|---|
| 01 | Selamat datang di EcoQuest | Logo → Nusantara Valley world map pan → district marker hover | "EcoQuest adalah petualangan edukasi…" |
| 02 | Cara bergerak | Keyboard overlay `WASD`/arrows → avatar walk → cut to phone with joystick drag → tap-to-move ring marker | "Di komputer gunakan tombol WASD…" |
| 03 | Cara berinteraksi | Approach ECO → highlight ring → `E` chip → dialogue panel | "Dekati karakter atau objek…" |
| 04 | Cara mengikuti tujuan | Gold route path, off-screen edge arrow, HUD objective card with distance | "Jalur emas dan penanda…" |
| 05 | Cara menyelesaikan mini-game | HUD quiz icon → mini-game question → pass state | "Mini-game menguji pemahaman…" |
| 06 | Cara mengambil keputusan | Decision panel with cost/benefit rows → pick → indicator delta | "Bandingkan biaya, manfaat…" |

## Accessibility requirements for the recording

- No essential information conveyed by color alone (pair with icons/labels).
- Minimum on-screen text size ≈ 24 px at 1080p.
- Captions carry all narration plus meaningful sound cues.
- No flashing above 3 Hz (WCAG 2.3.1).
- Provide a transcript in `VIDEO_TUTORIAL_TRANSCRIPT.md` alongside the release.
