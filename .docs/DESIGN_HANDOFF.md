# ECOQUEST — Design Handoff

Dokumen ini berisi screen inventory, komponen, design token, dan perilaku prototype untuk Phase 1. Semua keputusan desain produk mengacu ke [`.ECOQUEST_Project_Documentation/Desain_EcoQuest.md`](../.ECOQUEST_Project_Documentation/Desain_EcoQuest.md).

## Gameplay UI Refinement — Handoff

### Gameplay normal

- Canvas dominan di kolom utama, dashboard ekspedisi dan bilah informasi di bawahnya.
- Sidebar desktop: tujuan investigasi, catatan lapangan, status tahap keputusan. Pada layar sempit kolom jatuh vertikal tanpa overflow horizontal.
- Semua nilai progres berasal dari Zustand: `discoveries`, `objectiveTotal`, `gameStatus`, dan `interactTarget`.

### Fullscreen

- Root fullscreen: `GameplayStage` (`data-testid="gameplay-stage"`), mencakup canvas dan semua kontrol game.
- HUD: misi/progres kiri atas; jurnal, audio, kontrol virtual, Settings, fullscreen, jeda kanan atas; D-pad kiri bawah; Interaksi kanan bawah; prompt kontekstual bawah tengah.
- Surface HUD: `bg-paper/92`, border lembut, blur, shadow kecil. Overlay memakai `pointer-events-none`; kontrol interaktif memasang `pointer-events-auto`, sehingga sisa area tetap menuju canvas.
- Modal Settings/Journal dipindahkan ke stage ketika fullscreen. Panel belajar dan dialog adalah keturunan stage.

### Kontrol dan aksesibilitas

- Keyboard: WASD/panah bergerak, E interaksi, Escape jeda. Bilah info dapat disembunyikan dari Settings.
- D-pad dapat ditampilkan dengan tombol gamepad; otomatis aktif untuk pointer kasar kecuali Settings memilih `never`.
- Tombol Interaksi aktif hanya bila Phaser melaporkan hotspot dalam jangkauan. Semua tombol punya label ARIA, tooltip native, focus ring, status `aria-pressed`/disabled yang sesuai.

## 1. Screen inventory Phase 1

| ID | Nama | Tujuan | Status Phase 1 |
|---|---|---|---|
| `landing` | Landing Page | Memperkenalkan ECOQUEST dan CTA utama | Implementasi penuh |
| `menu` | Main Menu | Entry point sesi permainan | Implementasi penuh |
| `how-to-play` | Cara Bermain | Onboarding singkat | Implementasi penuh |
| `world-map` | Peta Nusantara Valley | Menampilkan 6 distrik dan status misi | Implementasi penuh |
| `mission-select` | Pilihan Misi | Preview 6 misi kampanye berurutan | Implementasi penuh |
| `game-prototype` | Mission 01 — Selamatkan Sungai | River District playable 2.5D Phaser dengan kontrol keyboard/touch | Implementasi Phase A; flow misi lanjut belum termasuk |
| `learning-panel` | Panel Belajar | Panel React dari hotspot Phaser, pause/resume dan progress retained | Implementasi penuh untuk eksplorasi |
| `dialogue` | Dialog Warga | Panel React untuk Bu Sari dan posko komunitas | Implementasi penuh untuk eksplorasi |

### Refinement visual

- World map island memakai fit content bounds dengan kontrol `−`, `Reset`, `+`, wheel zoom pointer-anchored, dan drag-pan clamped.
- Gameplay memakai canvas desktop sekitar 75vh, sidebar ringkas, objective overlay, pause overlay, touch D-pad/interact, dan fullscreen fallback.
- Landing preview memakai static SVG dari shared geography module; Phaser tetap lazy dan tidak dimuat pada landing.

## 2. User flow prototype

```text
Landing Page
  → Main Menu
      → How to Play
      → World Map
          → Mission Selection
              → Game Prototype
                  → Learning Panel (triggered by Phaser)
                  ← React command to Phaser (close/resume)
          ← Back to Main Menu
```

## 3. Design tokens

### Color palette

| Token | Hex | Penggunaan |
|---|---|---|
| `forest` | `#246747` | Primary action, heading emphasis |
| `forest-dark` | `#164A32` | Hover/pressed primary |
| `leaf` | `#4D8B53` | Accent positif |
| `mint` | `#E7F1DF` | Panel informasi, selected state |
| `cream` | `#FAFBF3` | Background utama |
| `paper` | `#FFFFFB` | Card/surface |
| `ink` | `#253F31` | Teks utama |
| `muted` | `#63705D` | Teks sekunder |
| `border` | `#E1E7D7` | Border card |
| `water` | `#079AC4` | Aksen air / SDG 6 |
| `market` | `#BC8617` | Aksen pasar / SDG 12 |
| `energy` | `#B78000` | Aksen energi / SDG 7 |
| `yellow` | `#E5BC50` | Highlight, reward |

### Typography

| Token | Desktop | Penggunaan |
|---|---|---|
| `display-xl` | 56–68 px | Hero landing |
| `heading-1` | 32–40 px | Heading halaman |
| `heading-2` | 24–30 px | Section/panel |
| `heading-3` | 18–22 px | Card title |
| `body-lg` | 16–18 px | Paragraf utama |
| `body` | 14–16 px | Isi card |
| `caption` | 12–13 px | Metadata, hint |

Font: `Nunito` untuk body, `Baloo 2` untuk display/heading.

### Shape & spacing

- Card radius: `24–28 px`
- Button radius: `14–18 px`
- Badge radius: `8–12 px`
- Border: `1 px` token border
- Spacing basis: kelipatan `4/8 px`

## 4. Component inventory Phase 1

| Komponen | Variants/states |
|---|---|
| `AppHeader` | desktop, mobile |
| `PrimaryButton` | default, hover, pressed, focus, disabled |
| `SecondaryButton` | default, focus, disabled |
| `Card` | default, selected, interactive |
| `Badge` | available, locked, completed, info |
| `MissionCard` | available, locked, active, completed |
| `DistrictMarker` | idle, selected, locked, completed, supporting; Phaser landmark hitbox + React district list |
| `GameCanvas` | loading, ready, error; single Phaser instance + cleanup |
| `IsoArt` | tile block, building, bridge, vegetation, character, ECO, shadow, depth baseline |
| `RiverVillage` | terrain, river bank, collision mask, props, NPC, ECO, hotspot registry |
| `LearningPanel` | open, closed, object-specific lesson, pause/resume |
| `DialoguePanel` | Bu Sari, warga community, open/closed |
| `EcoMascot` | idle, hint |

## 5. Responsive behavior

| Breakpoint | Mode |
|---|---|
| `< 800 px` | Mobile: stack, bottom sheet, touch controls |
| `800–1023 px` | Tablet |
| `1024–1279 px` | Desktop |
| `≥ 1280 px` | Wide desktop dengan max-width |

## 6. Batasan setelah Phase A visual acceptance

- Art dunia masih procedural vector placeholder; sprite atlas final dan art direction produksi belum masuk scope.
- Mission 01 sudah playable sebagai eksplorasi dan investigasi hotspot. Briefing lengkap, mini-game, decision, journal, impact report, assessment, simulation engine, dan persistence LocalStorage masuk Phase 2/3/4.
- Nilai/status distrik tetap simulasi presentation state; belum menjadi domain progression penuh.
- Touch control saat ini tersedia melalui typed `PLAYER_INPUT` bridge dan klik hotspot; UI d-pad visual khusus belum masuk scope.
- World map dan gameplay sudah punya responsive camera/canvas; layout React panel tetap mengikuti breakpoint handoff.
