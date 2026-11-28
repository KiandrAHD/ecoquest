# ECOQUEST — Design Handoff

Dokumen ini berisi screen inventory, komponen, design token, dan perilaku prototype untuk Phase 1. Semua keputusan desain produk mengacu ke [`.ECOQUEST_Project_Documentation/Desain_EcoQuest.md`](../.ECOQUEST_Project_Documentation/Desain_EcoQuest.md).

## 1. Screen inventory Phase 1

| ID | Nama | Tujuan | Status Phase 1 |
|---|---|---|---|
| `landing` | Landing Page | Memperkenalkan ECOQUEST dan CTA utama | Implementasi penuh |
| `menu` | Main Menu | Entry point sesi permainan | Implementasi penuh |
| `how-to-play` | Cara Bermain | Onboarding singkat | Implementasi penuh |
| `world-map` | Peta Nusantara Valley | Menampilkan 5 distrik dan status misi | Implementasi penuh |
| `mission-select` | Pilihan Misi | Preview 3 misi inti | Implementasi penuh |
| `game-prototype` | Game Prototype | Phaser canvas dengan interaksi dasar | Implementasi penuh |
| `learning-panel` | Panel Belajar | Panel React dari event Phaser | Implementasi penuh |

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
| `DistrictMarker` | idle, selected, locked, completed, supporting |
| `GameCanvas` | loading, ready, error |
| `LearningPanel` | open, closed |
| `EcoMascot` | idle, hint |

## 5. Responsive behavior

| Breakpoint | Mode |
|---|---|
| `< 800 px` | Mobile: stack, bottom sheet, touch controls |
| `800–1023 px` | Tablet |
| `1024–1279 px` | Desktop |
| `≥ 1280 px` | Wide desktop dengan max-width |

## 6. Prototype limitations Phase 1

- Belum ada karakter animasi lengkap; hanya placeholder sprite.
- Belum ada mini-game playable.
- Belum ada simulasi engine; indikator dan budget bersifat placeholder.
- Belum ada persistence LocalStorage.
- Belum ada assessment pre-test/post-test.
- World map bersifat representasi visual; navigasi ke game prototype.
