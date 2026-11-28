# ECOQUEST — Design Specification

> **Product:** ECOQUEST: The Future Is in Your Hands  
> **Document:** Desain_EcoQuest.md  
> **Version:** 1.0 — Design Baseline for Competition MVP  
> **Status:** Proposed design baseline; final approval required before implementation  
> **Last updated:** 28 November 2026  
> **Primary audience:** Pelajar usia 12–18 tahun  
> **Platform:** Responsive web application  
> **Design reference:** [Figma Make — ECOQUEST Learning Adventure](https://www.figma.com/make/UAggLApHMNth96UvgApsCQ/ECOQUEST-Learning-Adventure?code-node-id=0-6&p=f&t=EGVBXxmmcfpjpXaW-0&fullscreen=1)  
> **Repository:** https://github.com/KiandrAHD/ecoquest

---

## 1. Tujuan Dokumen

Dokumen ini menetapkan spesifikasi desain visual, struktur informasi, perilaku antarmuka, alur pengguna, keadaan komponen, responsivitas, aksesibilitas, serta aturan handoff desain ke implementasi ECOQUEST.

Dokumen ini menjadi acuan bersama untuk:

1. menjaga konsistensi desain antarhalaman dan antarfitur;
2. memastikan game world terasa seperti pengalaman game, bukan dashboard biasa;
3. menjaga agar pembelajaran menjadi inti gameplay;
4. memastikan desain sesuai dengan PRD, GDD, Education Framework, dan Technical Architecture;
5. memberi developer spesifikasi layar, state, interaksi, dan komponen yang dapat diuji;
6. mencegah prototype Figma disalahartikan sebagai implementasi game engine yang sudah selesai.

Dokumen ini melengkapi, bukan menggantikan, lima dokumen proyek yang sudah ada.

## 2. Sumber Acuan dan Hierarki Keputusan

### 2.1 Sumber acuan

| Sumber | Peran dalam desain |
|---|---|
| `PRD.md` | Tujuan produk, pengguna, kebutuhan, prioritas fitur, non-goals, dan acceptance criteria produk |
| `GDD.md` | Dunia game, karakter, kontrol, misi, indikator kota, keputusan, progression, dan reward |
| `EDUCATION_FRAMEWORK.md` | Learning outcomes, struktur materi, pemetaan SDGs, assessment, dan evaluasi edukatif |
| `TECHNICAL_ARCHITECTURE.md` | Pembagian tanggung jawab React/Phaser, shared state, simulation engine, data, dan persistence |
| `DEVELOPMENT_ROADMAP.md` | Urutan fase, milestone, exit criteria, dan batas scope |
| Figma Make prototype | Referensi visual dan interaksi UI terkini yang sedang dipilih |
| `docs/ECOQUEST-prototype.md` dalam source Figma Make | Catatan struktur prototype, alur, kontrol, state, dan batas implementasi prototype |

### 2.2 Hierarki keputusan

Jika ada perbedaan, gunakan urutan berikut:

1. Keputusan produk yang sudah dikunci dalam PRD.
2. Aturan gameplay dan dunia yang ditetapkan GDD.
3. Validitas tujuan belajar dan assessment dari Education Framework.
4. Batas arsitektur dan state ownership dari Technical Architecture.
5. Spesifikasi visual dan interaksi pada dokumen ini.
6. Perilaku yang kebetulan ada di prototype Figma Make.

Prototype adalah alat validasi pengalaman, bukan sumber kebenaran tunggal untuk nilai ekonomi game, indikator kota, atau aturan domain.

### 2.3 Status repository saat dokumen ini dibuat

Branch `main` yang diperiksa berisi folder `.ECOQUEST_Project_Documentation/` dengan enam dokumen awal (README, PRD, GDD, Education Framework, Technical Architecture, dan Development Roadmap). Source React yang diperiksa berasal dari Figma Make prototype, bukan source aplikasi yang sudah berada di repository GitHub. Karena itu, jangan menganggap file `App.tsx` dari Figma Make sebagai implementasi resmi repository atau menganggap Phaser sudah terintegrasi.

## 3. Ringkasan Produk dan Design Positioning

**ECOQUEST: The Future Is in Your Hands** adalah game edukasi berbasis web bertema pembangunan berkelanjutan. Pemain berperan sebagai **Young Future Architect** yang membantu kota fiktif **Nusantara Valley** memahami dan menyelesaikan masalah air, sampah, serta energi.

**Tagline pendukung:** *Learn Today. Shape Tomorrow.*

**Positioning desain:** education-first, game-driven, colorful 2D cartoon, dan mudah diakses melalui browser.

ECOQUEST bukan:

- website artikel yang hanya diberi ilustrasi game;
- simulator ilmiah atau prediksi dampak lingkungan nyata;
- platform sosial atau multiplayer;
- chatbot AI generatif;
- aplikasi yang mengukur pencapaian resmi SDGs.

ECOQUEST adalah pengalaman belajar single-player. Pemain menemukan masalah, memperoleh pengetahuan, mengambil keputusan dengan sumber daya terbatas, melihat konsekuensi di dalam model permainan, lalu merefleksikan pembelajaran.

## 4. Prinsip Desain

1. **Education-first:** materi, pertanyaan, umpan balik, dan refleksi harus menjadi bagian alami dari gameplay.
2. **Game feel matters:** eksplorasi harus terasa seperti mengendalikan karakter di dunia 2D, bukan memilih lokasi dari kartu dashboard saja.
3. **Consequences are visible:** keputusan harus mengubah indikator atau representasi kota dan disertai penjelasan sebab-akibat.
4. **Trade-offs are explicit:** biaya, manfaat, dan keterbatasan setiap pilihan terlihat sebelum konfirmasi.
5. **Failure is feedback:** jawaban salah atau anggaran kurang menghasilkan penjelasan dan opsi berikutnya, bukan hukuman permanen.
6. **Local context:** dunia terinspirasi lingkungan Indonesia, tetapi tetap fiktif dan tidak mengklaim mewakili kota tertentu.
7. **Accessible by default:** status tidak dibedakan hanya dengan warna; kontrol, ukuran teks, fokus, dan gerakan harus mempertimbangkan aksesibilitas.
8. **Evidence-aware:** fakta edukasi memiliki sumber; semua nilai ekonomi dan indikator kota diberi konteks sebagai simulasi game.
9. **Small but complete:** tiga misi yang selesai dan konsisten lebih penting daripada banyak fitur tambahan yang belum matang.

## 5. Target Pengguna dan Kebutuhan Desain

### 5.1 Pengguna utama

Pelajar usia sekitar 12–18 tahun yang menggunakan browser desktop atau mobile. Pengetahuan awal mereka tentang lingkungan dan SDGs dapat berbeda-beda.

### 5.2 Pengguna sekunder

- Guru atau pendamping yang ingin mencoba media pembelajaran interaktif.
- Juri kompetisi yang perlu memahami nilai produk dengan cepat.
- Orang tua atau komunitas pendidikan yang ingin melihat materi keberlanjutan diperkenalkan secara menarik.

### 5.3 Kebutuhan UX

| Kebutuhan | Respons desain |
|---|---|
| Memahami tujuan permainan dengan cepat | Landing page dengan pesan utama, ilustrasi kota, dan CTA yang jelas |
| Mengetahui apa yang harus dilakukan | Objective panel, mission briefing, petunjuk kontrol, dan feedback kontekstual |
| Tidak kewalahan membaca | Materi dibagi menjadi kartu dan bagian pendek dengan heading jelas |
| Memahami konsep abstrak | Ilustrasi, contoh lokal, mini-game, dan simulasi konsekuensi |
| Membandingkan solusi | Decision cards menampilkan biaya, manfaat, trade-off, dan dampak simulasi |
| Tidak kehilangan progres | Indikator progres dan informasi penyimpanan lokal |
| Bisa bermain di perangkat berbeda | Desktop keyboard/mouse dan mobile touch controls |

## 6. Identitas Visual dan Design System

### 6.1 Arah visual

Pertahankan gaya Figma pertama: **2D cartoon, colorful, nature-inspired, friendly, playful, dan polished**. Desain harus menarik bagi remaja, bukan terlalu kekanak-kanakan atau terlalu korporat.

Ciri visual:

- bentuk organik dan membulat;
- ilustrasi kota dengan detail yang cukup untuk dieksplorasi;
- karakter yang ekspresif dan konsisten;
- kartu dengan sudut membulat dan batas halus;
- hierarki judul yang kuat;
- warna cerah sebagai aksen, bukan seluruh bidang secara bersamaan;
- animasi singkat yang membantu feedback, bukan dekorasi berlebihan.

### 6.2 Color tokens

Token berikut mengikuti warna yang sudah digunakan prototype Figma saat diperiksa. Semua komponen baru harus mengacu ke token, bukan membuat warna acak per halaman.

| Token | Nilai | Penggunaan |
|---|---|---|
| `color.forest` | `#246747` | Primary action, logo accent, heading/action emphasis |
| `color.forest-dark` | `#164A32` | Hover/pressed primary, shadow button |
| `color.leaf` | `#4D8B53` | Accent positif, highlight, ilustrasi daun |
| `color.mint` | `#E7F1DF` | Panel informasi, selected state, surface lembut |
| `color.cream` | `#FAFBF3` | Background utama aplikasi |
| `color.paper` | `#FFFFFB` | Card/surface utama |
| `color.ink` | `#253F31` | Teks utama |
| `color.muted` | `#63705D` | Teks sekunder |
| `color.border` | `#E1E7D7` | Border card dan pembatas |
| `color.yellow` | `#E5BC50` / `#FFF0BF` | Highlight, hint, reward, perhatian ringan |
| `color.water` | `#079AC4` | Aksen air dan SDG 6 |
| `color.market` | `#BC8617` | Aksen pasar dan SDG 12 |
| `color.energy` | `#B78000` | Aksen energi dan SDG 7 |
| `color.warning-bg` | `#FFF0C9` | Feedback perlu diperhatikan |

Warna status harus disertai label atau ikon. Jangan menggunakan warna hijau/merah sebagai satu-satunya indikator benar/salah atau tersedia/terkunci.

### 6.3 Typography

| Peran | Font | Aturan |
|---|---|---|
| Display / heading | Baloo 2 | Judul besar, heading halaman, nama misi, dan judul karakter |
| Body / UI | Nunito | Paragraf, label, navigasi, tombol, keterangan, dan form |
| Numeric | Nunito dengan weight tegas | Koin, skor, progres, dan indikator |

Gunakan Nunito sebagai font utama isi. Gunakan Baloo 2 secara terukur untuk menjaga karakter playful tanpa mengorbankan keterbacaan.

### 6.4 Typography scale awal

| Token | Ukuran desktop | Penggunaan |
|---|---:|---|
| `display-xl` | 56–68 px | Hero landing |
| `heading-1` | 32–40 px | Heading halaman |
| `heading-2` | 24–30 px | Section dan panel utama |
| `heading-3` | 18–22 px | Card title dan subheading |
| `body-lg` | 16–18 px | Paragraf utama |
| `body` | 14–16 px | Isi card dan penjelasan |
| `caption` | minimum 12–13 px | Metadata, label, dan hint; jangan dipakai untuk informasi kritis |

Pada mobile, display dan heading dapat diturunkan secara proporsional. Isi penting tidak boleh menjadi terlalu kecil.

### 6.5 Shape, spacing, dan elevation

- Card utama: radius 24–28 px.
- Control/button: radius 14–18 px.
- Badge: radius 8–12 px atau pill jika sesuai konteks.
- Border: 1 px warna border token.
- Button primary dapat memakai shadow bawah yang halus untuk memberi kesan tactile.
- Gunakan spacing berbasis kelipatan 4/8 px; kelompok konten besar diberi jarak lebih lebar daripada elemen dalam satu card.
- Shadow dipakai untuk hierarchy, bukan pada setiap elemen.

### 6.6 Brand assets dan karakter

**ECO** adalah robot kecil bertema daun. Bentuk dasar dari prototype menjadi referensi karakter utama: badan hijau lembut, wajah gelap dengan mata ekspresif, daun di kepala, dan proporsi sederhana.

ECO digunakan untuk:

- sapaan pada landing/menu;
- panduan kontrol;
- hint dan educational facts;
- feedback jawaban;
- penjelasan konsekuensi;
- refleksi dan laporan belajar.

ECO bukan chatbot generatif. Dialog MVP merupakan konten statis/terkurasi. Jangan membuat UI chat bebas seolah-olah ECO dapat menjawab pertanyaan tanpa batas.

### 6.7 Illustration and game asset direction

- Pertahankan ilustrasi Nusantara Valley yang sudah ada sebagai key art landing dan world map sementara.
- Gunakan siluet objek yang mudah dikenali: sungai, rumah, pasar, sekolah, taman, panel surya, pepohonan, tempat sampah, dan fasilitas kota.
- Gunakan satu gaya outline, proporsi, pencahayaan, dan perspektif yang konsisten.
- Player character dan NPC perlu memiliki variasi state minimum: idle, walk, interact/talk, dan celebrate bila asset tersedia.
- Perubahan lingkungan setelah keputusan harus terlihat melalui asset/state yang berubah, bukan hanya angka pada card.
- Asset placeholder boleh digunakan saat prototype, tetapi harus diberi label internal dan diganti sebelum release candidate bila menjadi elemen penting.

## 7. Information Architecture

### 7.1 Navigasi utama

Navigasi publik:

- Beranda
- Jelajahi Dunia
- Tentang SDGs
- Cara Bermain
- Mulai Petualangan

Navigasi dalam petualangan:

- Peta Dunia
- Profil Penjelajah / Pengaturan
- Bantuan dan kontrol
- Kembali ke peta sesuai konteks

Navigasi permainan tidak boleh menampilkan terlalu banyak tautan yang mengalihkan pemain dari misi aktif. Saat game world aktif, tombol utama adalah jeda, suara, bantuan, dan objective.

### 7.2 Daftar layar

| ID | Nama layar | Fungsi |
|---|---|---|
| `beranda` | Landing / Beranda | Memperkenalkan ECOQUEST dan memulai petualangan |
| `menu` | Main Menu | Mulai baru, lanjutkan, panduan, dan pengaturan |
| `panduan` | Cara Bermain / Onboarding | Menjelaskan role, alur, kontrol, dan label simulasi |
| `pretest` | Penilaian Awal | Mengukur pengetahuan awal |
| `peta` | World Map | Memilih distrik, melihat status misi, dan mengakses pusat pendukung |
| `briefing` | Mission Briefing | Menjelaskan cerita, masalah, tujuan belajar, SDG, dan target misi |
| `dunia` | Interactive Game World | Eksplorasi karakter dan interaksi dengan NPC/objek |
| `belajar` | Learning Module | Menyampaikan konsep, fakta, contoh, pertanyaan pemantik, dan sumber |
| `keputusan` | Decision Panel | Memilih solusi dan meninjau biaya/manfaat/trade-off |
| `tantangan` | Knowledge Challenge | Memeriksa pemahaman pada misi aktif |
| `jurnal` | Decision Journal | Menyimpan alasan/refleksi dan rencana aksi |
| `dampak` | Mission Impact Report | Menunjukkan konsekuensi keputusan dan reward misi |
| `posttest` | Penilaian Akhir | Mengukur pemahaman setelah tiga misi |
| `laporan` | Learning Report | Membandingkan hasil pre/post dan meninjau jawaban |
| `sdg` | SDG Explorer | Menjelaskan enam SDGs terkait ECOQUEST |
| `profil` | Profile & Settings | Progres, pengaturan audio, ukuran teks, dan bantuan |

### 7.3 Core user journey

```text
Beranda
  → Main Menu
  → Cara Bermain / Onboarding
  → Pre-test
  → Peta Nusantara Valley
  → Mission Briefing
  → Game World / Exploration
  → Learning Module + Sources
  → Decision Panel + Confirmation
  → Knowledge Challenge
  → Decision Journal
  → Mission Impact Report
  → Peta / Misi berikutnya
  → Post-test setelah misi ketiga
  → Learning Report
```

SDG Explorer dan Profile/Settings dapat diakses dari navigasi tanpa mengganggu alur utama.

## 8. World Design — Nusantara Valley

### 8.1 Konsep kota

Nusantara Valley adalah kota fiktif yang terinspirasi lingkungan Indonesia. Kota memiliki lima distrik dengan peran yang berbeda. Peta harus memperlihatkan kelima distrik, tetapi hanya tiga distrik menjadi lokasi misi inti.

### 8.2 Lima distrik

| Distrik | Peran | Konten dan interaksi | Status misi |
|---|---|---|---|
| River District / Distrik Sungai | Area masalah air | Sungai, saluran air, warga, bukti pencemaran | Mission 01 — inti |
| Market District / Distrik Pasar | Area masalah sampah | Pasar, sampah organik, kemasan, titik pemilahan | Mission 02 — inti |
| Education District / Distrik Pendidikan | Pusat pembelajaran | SDG Explorer, materi, pengetahuan, akses belajar | Pusat pendukung; bukan misi tambahan |
| Green District / Distrik Hijau | Pusat refleksi dan ruang publik | Taman, ruang hijau, jurnal, rencana aksi | Pusat pendukung; bukan misi tambahan |
| Energy District / Distrik Energi | Area masalah energi | Sekolah/fasilitas, panel surya, lampu, penggunaan energi | Mission 03 — inti |

### 8.3 Peta dan status lokasi

Peta menampilkan:

- posisi kelima distrik;
- label distrik;
- label SDG terkait;
- status: Tersedia, Misi Aktif, Terkunci, Selesai, atau Pusat Pendukung;
- panel informasi distrik yang dipilih;
- syarat membuka distrik yang terkunci;
- CTA yang berubah sesuai status.

Pusat pendukung boleh dikunjungi sejak awal. Misi 01 tersedia pertama; Misi 02 terbuka setelah Misi 01 selesai; Misi 03 terbuka setelah Misi 02 selesai. Pemain dapat meninjau dampak atau mengulang misi yang selesai sesuai aturan progression.

Jangan menampilkan Education District dan Green District sebagai misi keempat/kelima. Penanda, label, dan panel harus menyatakan bahwa keduanya merupakan pusat pendukung.

## 9. Screen Specifications

Setiap screen harus memiliki tujuan, konten prioritas, aksi utama, dan state yang jelas. Copy antarmuka menggunakan Bahasa Indonesia.

### 9.1 Landing / Beranda

**Tujuan:** membuat pemain memahami janji ECOQUEST dalam beberapa detik dan memulai petualangan.

**Hierarki konten:**
1. Header dengan logo ECOQUEST dan navigasi utama.
2. Hero: label kecil, headline "Masa depan ada di tanganmu.", deskripsi singkat, CTA Mulai Petualangan, dan CTA Cara Bermain.
3. Ilustrasi utama Nusantara Valley dengan ECO dan/atau karakter penjelajah.
4. Ringkasan nilai: satu dunia, tiga misi, enam tujuan global, pilihan berdampak.
5. Tiga kartu misi inti.
6. Section alur belajar dan enam SDGs yang relevan.
7. Footer yang menjelaskan dunia fiksi dan nilai simulasi.

**Aksi utama:** Mulai Petualangan. Aksi sekunder: Cara Bermain dan Jelajahi semua misi.

**Aturan:** kartu misi di landing boleh mengarah ke briefing atau preview, tetapi tidak boleh melewati aturan unlock/progression saat sesi permainan berlangsung.

### 9.2 Main Menu

**Tujuan:** menjadi titik masuk sesi permainan.

Konten: ilustrasi kota sebagai background, sapaan ECO, identitas Young Future Architect, tombol Petualangan Baru/Lanjutkan Petualangan, Cara Bermain, dan Pengaturan.

State: first visit, no saved progress, existing progress, all missions completed, dan save unavailable. Bila progress ditemukan, tombol utama menjadi Lanjutkan Petualangan. Opsi memulai ulang harus meminta konfirmasi sebelum menghapus progres.

### 9.3 Cara Bermain / Onboarding

**Tujuan:** menjelaskan alur permainan dan mengurangi kebingungan sebelum pre-test.

Tampilkan tiga tahap ringkas:

1. Jelajahi — pilih distrik dan temukan petunjuk.
2. Pelajari & putuskan — baca materi, bandingkan solusi, pilih tindakan.
3. Lihat & refleksikan — amati hasil simulasi, jawab tantangan, dan tulis rencana aksi.

Tampilkan kontrol desktop dan mobile, penjelasan ECO, serta catatan bahwa semua indikator kota adalah simulasi permainan, bukan pengukuran SDGs resmi.

### 9.4 Pre-test / Penilaian Awal

**Tujuan:** mencatat pengetahuan sebelum pemain menyelesaikan misi.

Konten: judul Formulir A, deskripsi, progress indicator, nomor soal, topik/SDG, pertanyaan, pilihan jawaban, tombol Periksa Jawaban, feedback singkat, tombol Berikutnya, ringkasan skor, dan review jawaban.

State: belum memilih, pilihan dipilih, jawaban diperiksa, jawaban tepat, jawaban perlu dipelajari, berpindah soal, selesai, dan hasil tersimpan.

Jangan memberi semua feedback benar/salah sebelum jawaban dikunci. Jawaban yang sudah diperiksa tidak dapat berubah dalam percobaan yang sama.

### 9.5 World Map / Peta

**Tujuan:** memberi gambaran ruang, progres, dan pemilihan misi.

Layout desktop: peta ilustratif dominan di kiri, panel distrik terpilih di kanan. Di bawah atau di sekitar peta tersedia daftar distrik yang tetap dapat diakses tanpa mengandalkan klik titik kecil.

Panel distrik berisi nama, peran, status, deskripsi, SDG terkait, syarat unlock (jika terkunci), dan CTA yang sesuai.

State: available, active, locked, completed, supporting hub selected. Selected state harus tampak jelas pada marker dan panel. Marker mobile menggunakan nomor/ikon dengan label di panel, bukan label kecil bertumpuk.

### 9.6 Mission Briefing

**Tujuan:** memberi konteks cerita dan learning objectives sebelum eksplorasi.

Konten: nomor/nama misi, distrik, ilustrasi terkait, problem statement, apa yang akan dipelajari (maksimal 3 learning goals ringkas), SDG/target terkait, estimasi durasi bila sudah diuji, dan reward jika benar-benar digunakan.

CTA utama: Mulai Misi. Jangan menampilkan estimasi durasi sebagai jaminan; angka 15–20 menit dari prototype adalah perkiraan yang perlu divalidasi melalui playtest.

### 9.7 Interactive Game World / Jelajah

**Tujuan:** menjadi area utama yang terasa seperti game eksplorasi.

**Desktop layout:**

- Header misi: nama misi/distrik, Jeda, Suara, Bantuan.
- HUD ringkas: Koin Eco, objective, progress penemuan, dan status kota yang relevan.
- Area dunia 2D menjadi bagian visual terbesar.
- Karakter pemain terlihat di dalam world.
- NPC dan objek interaktif mempunyai hotspot/marker.
- Panel dialog/hint ECO berada di bawah atau samping game world dan tidak menutupi karakter/objek penting.
- Kontrol/shortcuts ditampilkan dengan jelas.

**Mobile layout:**

- Game world tetap menjadi elemen dominan.
- D-pad/virtual joystick dan tombol Interaksi berada di luar area yang paling penting atau di safe area bawah.
- Objective dan koin tampil ringkas; panel tambahan dapat dibuka/ditutup.
- Dialog/hint memakai bottom sheet yang tidak menutupi seluruh dunia.
- Portrait dan landscape harus diuji; orientasi tidak boleh menjadi syarat yang tidak dijelaskan.

**Controls:**

| Input | Aksi |
|---|---|
| WASD / Arrow Keys | Menggerakkan karakter |
| E (dan Space bila diimplementasikan) | Berinteraksi dengan objek terdekat |
| Klik hotspot | Memilih/mendekati lokasi atau objek |
| Escape | Pause / resume sesuai konteks |
| Mouse / touch | Memilih UI, marker, kartu, dan tombol |
| D-pad / virtual joystick | Gerakan pada mobile |
| Tombol Interaksi | Interaksi pada mobile |

**Interaction points minimum per misi:**

1. satu NPC yang menjelaskan masalah;
2. satu objek/lokasi yang memberi bukti atau konteks;
3. satu papan/objek pengetahuan ECO yang menyampaikan fakta atau hint.

Pemain harus memeriksa seluruh titik wajib sebelum tombol pembelajaran aktif. Prototype Figma saat ini menggunakan tiga titik per misi dan progress `0/3` sampai `3/3`.

**States:** idle, moving, near interactable, interaction open, visited, all clues visited, paused, help open, sound on/off, mission objective incomplete/complete, loading, and recoverable error.

**Important:** source prototype saat ini mensimulasikan koordinat/pergerakan pada React dan ilustrasi statis. Itu bukan collision/physics world dan bukan Phaser implementation. Desain final harus siap dipetakan ke Phaser, tetapi Figma preview tidak boleh diklaim sebagai Phaser.

### 9.8 Learning Module / Belajar

**Tujuan:** mengajarkan konsep yang diperlukan sebelum keputusan.

Struktur tetap:

1. Hook/pertanyaan pemantik.
2. Judul konsep.
3. Penjelasan singkat 2–4 paragraf atau beberapa kartu.
4. Ilustrasi/diagram sederhana.
5. Fakta utama dari sumber yang dapat ditelusuri.
6. Satu pertanyaan pemikiran atau quick check.
7. Bagian Sumber & Bacaan.
8. Tombol Siap Memilih Solusi.

Panel fakta ECO dapat menjadi kolom samping pada desktop dan card di bawah materi pada mobile. Jangan membebani pemain dengan teks panjang sebelum bermain.

**Source card** wajib menampilkan judul sumber, organisasi penerbit, target SDG terkait, tautan eksternal, dan ringkasan fakta. Bedakan fakta rujukan dari asumsi game.

### 9.9 Decision Panel / Keputusan

**Tujuan:** memungkinkan pemain membandingkan pilihan secara sadar.

Setiap kartu solusi menampilkan:

- nama solusi;
- biaya Koin Eco;
- manfaat/indikator yang dipengaruhi;
- trade-off/keterbatasan;
- status dipilih/tidak dipilih;
- state anggaran tidak cukup.

Setelah pemain memilih opsi, panel pratinjau memperlihatkan nilai sebelum → sesudah untuk indikator terkait dan penjelasan perubahan. Tombol Konfirmasi Keputusan membuka dialog ringkas yang menyebut pilihan, biaya, dampak ringkas, dan tindakan konfirmasi.

**States:** default, selected, insufficient budget, preview, confirm dialog, confirmed, validation error, and already-applied. Konfirmasi harus satu kali saja; cegah penerapan keputusan ganda.

### 9.10 Knowledge Challenge / Tantangan

**Tujuan:** mengecek apakah pemain memahami konsep sebelum refleksi.

Tampilkan satu pertanyaan kontekstual, opsi jawaban, feedback, dan tombol lanjut. Jawaban benar membuka langkah refleksi. Jawaban salah menampilkan penjelasan yang membantu pemain mencoba lagi atau meninjau materi.

Jangan menggunakan feedback yang mempermalukan pemain. Jangan membuat tombol lanjut terlihat aktif sebelum kondisi minimum tercapai.

### 9.11 Decision Journal / Jurnal

**Tujuan:** menghubungkan keputusan permainan dengan alasan dan rencana aksi.

Konten: misi yang sedang diselesaikan, solusi yang dipilih, pertanyaan refleksi, textarea, contoh kalimat pembuka, dan tombol Simpan Refleksi & Lihat Dampak.

Minimal validasi: teks tidak kosong setelah trim. Tampilkan status tersimpan. Bila pemain sudah menyelesaikan misi, halaman menampilkan catatan yang tersimpan, bukan form kosong yang dapat menimpa data tanpa peringatan.

### 9.12 Mission Impact Report / Dampak

**Tujuan:** menunjukkan konsekuensi pilihan dan memberikan penutupan misi.

Konten:

- nama solusi yang diterapkan;
- before/after indicator;
- penjelasan mengapa indikator berubah;
- trade-off yang masih ada;
- badge/reward bila sistem reward aktif;
- pelajaran utama;
- CTA ke misi berikutnya atau post-test.

Semua nilai harus diberi label **Simulasi game**. Jangan menampilkan angka sebagai data real-time, hasil pengukuran lapangan, atau indeks resmi SDGs.

### 9.13 Post-test / Penilaian Akhir

Menggunakan layout yang sama dengan pre-test agar mudah dibandingkan, tetapi menggunakan Formulir B dengan skenario/pertanyaan berbeda dan learning outcomes yang setara. Tampilkan label Penilaian Akhir secara jelas.

### 9.14 Learning Report / Laporan Belajar

Tampilkan skor pre-test, skor post-test, perbedaan poin persentase, ringkasan hasil tiap tema, review jawaban, dan ajakan menerapkan satu aksi kecil.

Pernyataan wajib: perbedaan skor adalah perubahan hasil jawaban peserta pada dua tes tersebut, bukan bukti bahwa ECOQUEST sendirian menyebabkan peningkatan atau bukti dampak pendidikan populasi.

### 9.15 SDG Explorer

Menampilkan enam tujuan yang relevan dengan ECOQUEST:

| SDG | Nama | Peran |
|---|---|---|
| 4 | Pendidikan Berkualitas | Dasar pembelajaran keberlanjutan; target 4.7 |
| 6 | Air Bersih dan Sanitasi Layak | Misi Sungai; target 6.3 dan konteks partisipasi 6.b |
| 7 | Energi Bersih dan Terjangkau | Misi Energi; target 7.2 dan 7.3 |
| 11 | Kota dan Permukiman Berkelanjutan | Tema lintas kota; target 11.6 |
| 12 | Konsumsi dan Produksi yang Bertanggung Jawab | Misi Sampah; target 12.5 dan 12.8 |
| 13 | Penanganan Perubahan Iklim | Konteks edukasi iklim; target 13.3 |

Setiap card/halaman SDG mencantumkan nama tujuan, ringkasan dalam bahasa sederhana, hubungan dengan misi, target terkait, dan sumber resmi. Jangan menyatakan ECOQUEST “mencapai” atau “mengukur” SDG.

### 9.16 Profile & Settings

**Tujuan:** memperlihatkan jejak petualangan dan preferensi kenyamanan.

Konten: jumlah misi selesai, daftar status misi, tautan Learning Report, pengaturan isyarat suara, ukuran teks, cara bermain, dan informasi penyimpanan lokal.

Jika progress tersimpan di LocalStorage, jelaskan bahwa data berada pada browser/perangkat saat ini dan tidak tersinkron ke cloud. Opsi reset progress harus memunculkan konfirmasi yang jelas.

## 10. Game World — Detail Interaksi dan Layout

### 10.1 Prioritas visual

Area game harus lebih dominan daripada panel UI. Tujuan pemain adalah melihat dunia dan karakter terlebih dahulu, lalu membaca objective atau dialog ketika dibutuhkan.

### 10.2 HUD

HUD minimal:

- Koin Eco / anggaran berjalan;
- objective aktif;
- progress petunjuk, misalnya `2/3 lokasi diperiksa`;
- pause/help/audio controls;
- ringkasan indikator kota yang relevan.

Jangan menaruh seluruh informasi di satu bar padat. Pada mobile, sebagian data dapat berada pada drawer/expandable panel.

### 10.3 Interactable object states

| State | Visual treatment | Feedback |
|---|---|---|
| Idle | Marker dan label default | Tidak ada prompt aktif |
| Nearby | Outline/scale/highlight | `Tekan E untuk berinteraksi` |
| Selected | Marker aktif dan panel siap | Nama objek/NPC terlihat |
| Visited | Check/icon visited | Progress petunjuk bertambah |
| Disabled/paused | Tampilan nonaktif | Tidak bisa dipicu ketika pause |

Marker harus memiliki label atau tooltip. Perbedaan state tidak boleh hanya menggunakan warna.

### 10.4 Dialogue panel

Dialog NPC/ECO menampilkan nama karakter, portrait/karakter, teks pendek, dan tombol aksi seperti Lanjutkan, Periksa, atau Tutup. Hindari dialog panjang yang menghalangi area game. Dialog harus bisa ditutup dan dapat dibuka kembali bila konten masih dibutuhkan.

### 10.5 Pause state

Saat pause:

- gerakan pemain dan interaksi dunia dihentikan;
- tampilkan overlay yang jelas dan tombol Lanjutkan;
- sediakan bantuan/kontrol bila relevan;
- jangan menghapus progress;
- keyboard Escape dapat toggle pause hanya ketika fokus tidak berada pada input atau kontrol yang memakai Escape.

### 10.6 Mobile touch controls

D-pad/joystick dan tombol interaksi minimal 44×44 px (target praktis 48 px atau lebih). Beri jarak antarcontrol agar tidak salah tekan. Letakkan kontrol di bawah/samping area bermain dengan mempertimbangkan safe area layar. Jangan menutupi NPC, titik interaksi, dialog, atau objective penting.

## 11. Mission-specific UX

### 11.1 Mission 01 — Save Our River / Selamatkan Sungai Kita

**District:** River District  
**Core SDG:** 6 (target utama 6.3; konteks 11.6/12.5 bila relevan)  
**Learning objective:** mengidentifikasi sumber pencemaran dan menjelaskan pentingnya pengolahan limbah serta pencegahan pencemaran.

**Exploration points:**

1. Bu Sari / warga sungai — memperkenalkan masalah sungai.
2. Saluran air — memperlihatkan sumber pencemar dan perlunya menangani sumbernya.
3. Papan pengetahuan ECO — fakta kualitas air dan pengolahan air limbah.

**Learning content:** air bersih, limbah domestik/industri, IPAL, pencegahan pencemaran, peran komunitas.

**Decision options yang sudah muncul di prototype:**

- Bangun IPAL komunal.
- Bersihkan sampah sungai.
- Pasang papan larangan.

Ketiganya harus menampilkan trade-off yang berbeda. Membersihkan sampah yang sudah ada tidak boleh digambarkan setara dengan menghentikan sumber pencemaran.

**Challenge:** cara terbaik mencegah limbah rumah tangga mencemari sungai.

**Reflection prompt:** mengapa membersihkan sungai saja belum cukup bila sumber limbah tetap ada?

### 11.2 Mission 02 — Zero Waste Neighborhood / Kampung Minim Sampah

**District:** Market District  
**Core SDG:** 12 (target 12.5 dan 12.8; konteks 11.6)  
**Learning objective:** mengelompokkan contoh sampah dan memilih pendekatan reduce, reuse, recycle, atau composting yang relevan.

**Exploration points:**

1. Pak Budi / pedagang — memperkenalkan masalah sampah pasar.
2. Tempat pemilahan — menunjukkan sampah organik bercampur dengan kemasan.
3. Papan pengetahuan ECO — fakta pemilahan dan ekonomi sirkular.

**Learning content:** pencegahan sampah, reduction, reuse, recycling, kompos, dan aturan pemilahan setempat.

**Decision options yang sudah muncul di prototype:**

- Bank sampah & kompos.
- Stasiun isi ulang.
- Tambah tempat sampah.

Materi harus mengajarkan bahwa aturan pemilahan dapat berbeda antarwilayah/fasilitas. Klasifikasi dalam game adalah penyederhanaan pembelajaran.

**Challenge:** pemilahan kulit pisang ke kategori organik/kompos.

**Reflection prompt:** mengapa mengurangi sampah dari sumbernya lebih baik daripada hanya membersihkan setelah menumpuk?

### 11.3 Mission 03 — Power the Future / Energi untuk Masa Depan

**District:** Energy District  
**Core SDG:** 7 (target 7.2 dan 7.3; dukungan edukasi iklim 13.3)  
**Learning objective:** mengenali energi terbarukan dan menjelaskan peran efisiensi energi.

**Exploration points:**

1. Bu Rani / guru — memperkenalkan kebutuhan energi sekolah/kota.
2. Atap sekolah — menunjukkan potensi panel surya dan pemborosan energi.
3. Papan pengetahuan ECO — fakta energi terbarukan dan efisiensi.

**Learning content:** energi surya/angin, kebutuhan energi, efisiensi, dan kesadaran iklim.

**Decision options yang sudah muncul di prototype:**

- Panel surya sekolah.
- Lampu LED & audit energi.
- Kampanye hemat listrik.

**Challenge:** memilih gabungan energi terbarukan dan efisiensi untuk transisi energi.

**Reflection prompt:** mengapa efisiensi energi tetap penting meskipun kota menggunakan energi terbarukan?

## 12. Education UX and Assessment Design

### 12.1 Learning loop

```text
Discover → Learn → Decide → Experience → Reflect → Apply
```

Setiap misi harus memenuhi semua tahap. Jangan menghilangkan tahap refleksi hanya untuk mempercepat gameplay.

### 12.2 Learning module template

Setiap module content memiliki:

- `title`;
- `hook/question`;
- `learningObjective`;
- `conceptText`;
- `visualAsset`;
- `example`;
- `keyFact`;
- `quickCheck`;
- `sources[]`;
- `sdgTargets[]`;
- `gameConnection`.

### 12.3 Assessment design

Pre-test memakai Formulir A dan post-test memakai Formulir B. Kedua bentuk harus mengukur learning outcomes yang sama melalui skenario/pertanyaan berbeda dan tingkat kesulitan yang sebanding.

Tiga domain wajib:

1. air dan pengolahan limbah;
2. pemilahan/pengurangan sampah;
3. energi terbarukan dan efisiensi.

Prototype saat ini memperlihatkan 3 soal pada setiap form (satu soal per domain). Education Framework merekomendasikan assessment yang lebih luas, yaitu 9–12 pertanyaan dengan cakupan 3–4 pertanyaan per tema. Rekomendasi desain: struktur UI harus mendukung question bank dinamis; jumlah item final diputuskan saat content validation. Bila MVP mempertahankan 3 soal per form karena keterbatasan waktu, tampilkan hasil sebagai quick knowledge check, bukan alat ukur komprehensif.

### 12.4 Feedback states

- belum memilih jawaban;
- jawaban terpilih;
- jawaban dikunci/diperiksa;
- jawaban benar dengan penjelasan;
- jawaban salah dengan penjelasan yang membimbing;
- pertanyaan berikutnya;
- assessment selesai;
- review jawaban.

### 12.5 Learning Report

- tampilkan skor aktual, jumlah benar, total pertanyaan, dan persentase;
- hitung perubahan skor secara matematis;
- jelaskan bahwa perubahan hasil dua tes bukan bukti kausalitas;
- tampilkan ringkasan per tema jika jumlah pertanyaan mencukupi;
- sediakan review jawaban dan rencana aksi.

## 13. Decision System, City Indicators, and Economy UI

### 13.1 Decision card contract

Setiap option harus memiliki:

- `id` stabil;
- `title`;
- `cost`;
- `deltas` untuk indikator simulasi;
- `explanation`;
- `tradeoff`;
- `learningFeedback`;
- optional `visualOutcome`.

Komponen harus memperlihatkan biaya sebelum pemain mengonfirmasi. Bila budget tidak cukup, tombol disabled disertai informasi kekurangan Koin Eco dan alternatif yang tersedia.

### 13.2 Canonical city indicators

GDD dan Technical Architecture menetapkan empat indikator game berskala 0–100:

| Key | Label UI Bahasa Indonesia | Penjelasan |
|---|---|---|
| `environment` | Kualitas Lingkungan | Kondisi lingkungan di dalam model permainan |
| `communityWellbeing` | Kesejahteraan Warga | Kualitas hidup/kepuasan warga di dalam model permainan |
| `economy` | Kondisi Ekonomi | Kestabilan aktivitas ekonomi kota dalam model permainan |
| `resourceEfficiency` | Efisiensi Sumber Daya | Efisiensi pemanfaatan sumber daya di dalam model permainan |

Keempatnya adalah state domain yang canonical. Semua nilai dibatasi 0–100. Formula City Score dari GDD adalah formula game internal dan tidak boleh disebut sebagai skor SDGs resmi.

### 13.3 Alignment issue dengan prototype

Figma prototype saat ini menampilkan tiga angka: Lingkungan, Kenyamanan, dan Kesadaran; ImpactValues juga menggunakan tiga baris. Ini belum sama dengan empat indikator canonical di GDD/Architecture.

**Keputusan desain yang direkomendasikan:**

- Impact Report harus menampilkan empat indikator canonical agar konsisten dengan domain model.
- HUD gameplay boleh menampilkan dua atau tiga indikator paling relevan agar tidak terlalu padat, tetapi data berasal dari empat state canonical.
- “Kesadaran Lingkungan” dipindahkan menjadi learning/knowledge metric jika ingin dipertahankan; jangan menyebutnya indikator kota tanpa menambahkannya secara resmi ke GDD dan Architecture.
- “Kenyamanan Warga” harus diseragamkan sebagai “Kesejahteraan Warga” jika merepresentasikan `communityWellbeing`.

### 13.4 Initial budget alignment issue

GDD mencantumkan initial budget proposal 1.000 Eco Coins; prototype Figma dimulai dari 150 Koin Eco dan memberi hadiah 60 koin setelah misi. Pilihan biaya pada prototype berkisar 15–90 koin.

**Keputusan desain:** komponen UI tidak boleh meng-hardcode nilai budget. Seluruh nominal diambil dari configuration/game state. Untuk balancing awal, 150 Koin Eco dengan reward 60 per misi adalah baseline prototype yang paling dekat dengan keputusan yang terlihat saat ini; angka 1.000 pada GDD harus direvisi atau biaya/reward harus diskalakan sebelum domain model dikunci. Ini adalah keputusan balancing yang wajib disepakati saat technical spike/playtest, bukan sekadar perubahan kosmetik.

### 13.5 Before/after presentation

Impact Report harus menampilkan:

- nilai sebelum;
- nilai sesudah;
- perubahan (+/−);
- label “Simulasi game”;
- satu kalimat penjelasan untuk setiap perubahan;
- trade-off yang masih ada.

Gunakan bar, angka, dan teks. Jangan hanya mengandalkan warna atau grafik.

### 13.6 Simulation rules

- UI tidak menghitung delta sendiri.
- Keputusan diterapkan melalui simulation engine.
- Anggaran tidak boleh negatif.
- Indikator di-clamp 0–100.
- Keputusan yang sama tidak boleh diterapkan dua kali.
- Input state dan keputusan yang sama menghasilkan hasil yang sama (deterministik).
- Setiap delta memiliki penjelasan yang terlihat.

## 14. Component Library and Interaction States

### 14.1 Core reusable components

| Component | Responsibility | Variants/states |
|---|---|---|
| `AppHeader` | Brand dan navigasi | desktop, mobile, active link |
| `PrimaryButton` | Aksi utama | default, hover, pressed, focus, disabled, loading |
| `SecondaryButton` | Aksi sekunder | default, hover, focus, disabled |
| `IconButton` | Kontrol ringkas | default, pressed, disabled, accessible label |
| `Card` | Surface konten | default, selected, interactive, disabled |
| `Badge` | Status, SDG, metadata | available, active, locked, completed, info |
| `ProgressBar` | Progres misi/assessment | zero, in-progress, complete |
| `MissionCard` | Preview misi | available, locked, active, completed |
| `DistrictMarker` | Penanda peta | idle, selected, locked, completed, supporting hub |
| `HUDPanel` | Koin, objective, city state | compact, expanded |
| `InteractionMarker` | Objek/NPC game world | idle, nearby, visited, disabled |
| `DialoguePanel` | NPC/ECO dialogue | open, closed, scrollable |
| `LearningCard` | Materi edukasi | standard, fact, question, source |
| `DecisionCard` | Pilihan solusi | default, selected, insufficient budget, confirmed |
| `ImpactMetric` | Perubahan indikator | before/after, increase, decrease, neutral |
| `QuestionOption` | Pilihan assessment | idle, selected, correct, incorrect, locked |
| `FeedbackPanel` | Penjelasan jawaban/aksi | success, retry, info, warning |
| `TextAreaField` | Decision Journal | empty, focused, filled, error |
| `Dialog` | Konfirmasi dan peringatan | open, closed, focus trapped |
| `SettingsToggle` | Preferensi pengguna | on, off, disabled |

### 14.2 Consistency rules

- Setiap tombol harus memiliki label aksi yang spesifik.
- Icon-only control wajib memiliki accessible name/tooltip.
- Tombol disabled harus menjelaskan alasan bila alasan memengaruhi keputusan pemain.
- Card clickable harus memperlihatkan affordance hover/focus/selected.
- Status locked/available/completed selalu memiliki teks/ikon.
- Semua dialog harus memiliki tombol tutup dan label yang jelas.
- Komponen yang sama tidak boleh memiliki padding, radius, atau font yang berbeda tanpa alasan.

## 15. Responsive Design Specification

Breakpoint berikut adalah baseline desain dan dapat disesuaikan setelah implementasi diuji:

| Viewport | Mode | Perilaku |
|---|---|---|
| `< 800 px` | Mobile | Navigasi ringkas, card bertumpuk, panel menjadi bottom sheet, touch controls |
| `800–1023 px` | Tablet/small desktop | Layout 1–2 kolom; game world dominan; panel dapat turun ke bawah |
| `1024–1279 px` | Desktop | Peta/game dan panel samping dapat memakai 2 kolom |
| `≥ 1280 px` | Wide desktop | Konten dibatasi max-width; jangan meregangkan teks atau card terlalu jauh |

**Mobile rules:**

- CTA utama mudah dijangkau;
- body text tetap terbaca;
- touch target minimum 44×44 px (rekomendasi 48 px untuk kontrol game);
- game controls tidak menutupi hotspot;
- marker peta tidak saling menumpuk;
- dialog dan panel dapat discroll;
- tidak ada horizontal overflow;
- game world diuji pada portrait dan landscape.

## 16. Accessibility and Inclusive UX

Target desain mengacu pada prinsip WCAG 2.2 AA sebagai tujuan pemeriksaan, bukan klaim kepatuhan otomatis.

1. Kontras teks dan background harus cukup, terutama untuk caption dan label kecil.
2. Keyboard focus harus terlihat dengan outline/ring yang konsisten.
3. Semua tombol/icon memiliki label yang dapat dibaca teknologi bantu.
4. Progress menggunakan semantic progressbar dengan nilai dan label.
5. Status tidak hanya disampaikan lewat warna; kombinasikan teks/ikon.
6. Dialog mengelola fokus: fokus masuk ke dialog, Tab/Shift+Tab tetap di dalam, Escape menutup bila aman, dan fokus kembali ke pemicu.
7. Pengaturan teks besar meningkatkan body, deskripsi, dan label yang relevan.
8. Animasi menghormati `prefers-reduced-motion`; transisi non-esensial dapat dikurangi.
9. Suara opsional dan dapat dimatikan.
10. Kontrol mobile memiliki ukuran dan jarak yang memadai.
11. Informasi penting tidak hanya disampaikan lewat animasi atau suara.
12. Hindari kedipan cepat, gerakan terus-menerus, dan efek yang mengganggu fokus belajar.

Pemeriksaan kontras, keyboard, screen reader, zoom, dan perangkat nyata tetap harus dilakukan pada aplikasi hasil implementasi; screenshot Figma tidak cukup untuk mengklaim aksesibilitas penuh.

## 17. Interaction and Motion Guidelines

- Hover: perubahan elevasi/warna kecil, durasi singkat.
- Pressed: tombol tactile menurun sedikit; jangan sampai menggeser layout secara drastis.
- Selected: border/highlight dan label status.
- Success: feedback jelas dengan ikon dan penjelasan; animasi singkat opsional.
- Incorrect/retry: warna/peringatan lembut, penjelasan, jalur belajar ulang.
- Pause: overlay menahan input game; UI React tetap dapat mengelola resume/help.
- Scene transitions: gunakan fade/slide singkat; jangan menunda pemain hanya untuk dekorasi.
- Reduced motion: hilangkan gerakan dekoratif dan gunakan perubahan state yang langsung.

## 18. Content and Microcopy Guidelines

- Gunakan Bahasa Indonesia yang ramah, jelas, dan sesuai usia 12–18 tahun.
- Gunakan kalimat aktif dan satu gagasan utama per kalimat.
- Hindari jargon tanpa definisi singkat.
- Pakai istilah konsisten: Koin Eco, Distrik, Misi, Penilaian Awal, Penilaian Akhir, Jurnal Keputusan, Laporan Belajar, Simulasi game.
- Jangan menyebut pemain gagal secara personal; jelaskan tindakan/konsep yang perlu dipelajari.
- Tombol menggunakan kata kerja: Mulai Misi, Periksa Jawaban, Terapkan Solusi, Simpan Refleksi, Lanjutkan Petualangan.
- Setiap informasi fakta memiliki sumber; jangan membuat statistik lingkungan fiktif tampak seperti fakta lapangan.

## 19. Technical Handoff: React, Phaser, and State Ownership

Desain ini perlu diterjemahkan sesuai `TECHNICAL_ARCHITECTURE.md`.

### 19.1 React owns

- landing, main menu, onboarding;
- navigation dan route/screen state;
- mission briefing;
- learning modules dan source cards;
- pre-test/post-test;
- decision cards dan confirmation dialogs;
- Decision Journal;
- Impact Report dan Learning Report;
- SDG Explorer;
- Profile/Settings dan accessibility controls;
- LocalStorage lifecycle dan save status.

### 19.2 Phaser owns

- game canvas dan world rendering;
- camera dan world layout;
- player movement dan animation;
- NPC/object sprites;
- hotspot/proximity interaction;
- world visual state dan environmental animation;
- mini-game yang memang membutuhkan interaksi dunia 2D.

### 19.3 Simulation engine owns

- validasi budget;
- application of decision;
- city indicator deltas;
- mission completion dan unlock rules;
- score/reward calculations;
- duplicate action protection.

### 19.4 Shared state rule

Zustand menjadi sumber kebenaran shared domain state. Phaser hanya menyimpan state visual sementara seperti posisi sprite, animasi, camera, dan pointer state. Budget, completion, decision, dan city indicators tidak boleh memiliki salinan otoritatif terpisah di Phaser.

### 19.5 Typed event examples

- `GAME_READY`
- `PLAYER_INTERACTED`
- `MISSION_OBJECTIVE_UPDATED`
- `REQUEST_OPEN_LEARNING_PANEL`
- `REQUEST_OPEN_DECISION_PANEL`
- `DECISION_APPLIED`
- `MISSION_COMPLETED`
- `PAUSE_GAME`
- `RESUME_GAME`

React membuka panel ketika menerima event dari Phaser. React mengirim command ke Phaser untuk pause/resume, fokus objek, atau refresh visual world. Jangan menaruh isi materi edukasi panjang di canvas Phaser; gunakan panel React.

## 20. Persistence and Data Presentation

- Progress disimpan secara lokal di browser untuk MVP.
- UI harus menyatakan bahwa save tidak tersinkron ke cloud.
- Tampilkan feedback ketika storage gagal dan jelaskan bahwa progress hanya berlaku selama sesi.
- Reset progress wajib meminta konfirmasi.
- Data yang ditampilkan di screen berasal dari shared state/data definitions; jangan hardcode nilai yang berbeda pada komponen UI.
- Question content, lesson content, mission text, source references, decision options, dan SDG mapping dipisahkan dari component rendering.

## 21. Prototype vs Production Boundary

Figma Make prototype terkini merupakan prototype interaktif berbasis React dengan CSS/Tailwind dan state lokal. Catatan prototype menyebut:

- map, learning, decision, assessment, reflection, impact, profile/settings sudah memiliki representasi screen;
- eksplorasi memakai koordinat karakter dan hotspot sederhana;
- klik marker dapat memindahkan karakter ke titik interaksi;
- keyboard dan directional pad mengubah posisi karakter;
- suara berupa interaction cue sederhana, bukan musik latar;
- seluruh progres disimpan di LocalStorage;
- prototype bukan implementasi Phaser dan belum menjadi source code pada repository GitHub.

Implementasi production harus mengadaptasi perilaku tersebut ke arsitektur React + Phaser. Jangan menyalin koordinat CSS prototype sebagai sistem movement akhir tanpa mempertimbangkan world coordinate, camera, collision, scale, dan device input.

## 22. Design QA and Acceptance Criteria

### 22.1 Visual consistency

- [ ] Palet, typography, radius, spacing, dan shadow konsisten.
- [ ] ECO, player, NPC, building, dan object memakai art direction yang sama.
- [ ] Judul, body, metadata, dan CTA memiliki hierarki yang jelas.
- [ ] Semua layar utama memiliki empty/locked/active/completed state yang relevan.

### 22.2 User flow

- [ ] Pengguna dapat menyelesaikan alur dari landing sampai Learning Report.
- [ ] Pengguna dapat kembali ke peta tanpa kehilangan progres.
- [ ] Locked mission menjelaskan syarat unlock.
- [ ] Supporting hub tidak ditampilkan sebagai core mission.
- [ ] Semua CTA melakukan aksi yang sesuai label.

### 22.3 Gameplay

- [ ] Game world memiliki player, NPC/object hotspots, objective, progress, pause, dan interaksi.
- [ ] Desktop control menggunakan WASD/arrow keys dan tombol interaksi.
- [ ] Mobile control dapat digunakan tanpa menutupi konten penting.
- [ ] Semua interaction points memiliki feedback idle/nearby/visited.
- [ ] UI game tidak mengambil alih area visual dunia.

### 22.4 Education and decision

- [ ] Setiap misi memiliki learning objective, materi, fakta, sumber, tantangan, dan refleksi.
- [ ] Sumber materi dapat dibuka dan berasal dari organisasi/sumber relevan.
- [ ] Pre/post test memiliki learning outcomes setara.
- [ ] Skor berasal dari jawaban aktual.
- [ ] Decision card memperlihatkan cost, benefit, trade-off, dan status budget.
- [ ] Impact Report menjelaskan sebab-akibat dan memberi label “Simulasi game”.
- [ ] Tidak ada klaim pengukuran pencapaian SDGs.

### 22.5 Accessibility and responsive

- [ ] Tidak ada overflow horizontal pada viewport target.
- [ ] Keyboard focus terlihat.
- [ ] Touch targets memadai.
- [ ] Status tidak bergantung pada warna saja.
- [ ] Reduced motion dan ukuran teks besar ditangani.
- [ ] Dialog mengelola fokus dengan benar.

### 22.6 Technical handoff

- [ ] Komponen React dan Phaser memiliki tanggung jawab yang jelas.
- [ ] Domain state canonical hanya satu sumber.
- [ ] Nilai budget dan indicator tidak di-hardcode di UI.
- [ ] Prototype-only behavior diberi label dan tidak diklaim sebagai production behavior.
- [ ] Setiap visual asset penting memiliki nama, ukuran, format, dan lokasi handoff.

## 23. Mismatch Register and Decisions to Resolve

Tabel ini sengaja mencatat perbedaan antarspesifikasi. Jangan mengubah angka/aturan secara diam-diam.

| ID | Area | Sumber A | Sumber B | Rekomendasi desain | Tindak lanjut |
|---|---|---|---|---|---|
| D-01 | City indicators | GDD/Architecture: 4 indikator (environment, community wellbeing, economy, resource efficiency) | Figma prototype: 3 nilai (lingkungan, kenyamanan, kesadaran) | Gunakan 4 indikator canonical dari GDD; pindahkan “kesadaran” menjadi learning metric | Sinkronkan ImpactValues, HUD, GDD, dan data model |
| D-02 | Initial budget | GDD proposal: 1.000 Eco Coins | Figma prototype: 150 Koin Eco, biaya 15–90, reward +60 | Gunakan konfigurasi tunggal; 150 adalah baseline prototype yang lebih dekat dengan pilihan biaya sekarang | Balance test dan putuskan angka final; update GDD jika disetujui |
| D-03 | Assessment length | Education Framework: rekomendasi 9–12 item, 3–4 per tema | Figma prototype: 3 item per form | UI harus dinamis; 3 item per form hanya quick-check fallback | Validasi kapasitas konten dan putuskan jumlah final sebelum final release |
| D-04 | Game world | GDD/Architecture: Phaser world dan scene | Figma prototype: koordinat React/DOM dan ilustrasi | Gunakan Figma untuk visual target; implementasi gerak/world pada Phaser | Buktikan melalui technical spike dan vertical slice |
| D-05 | Initial city status | GDD proposal: environment 45, community 55, economy 60, resource 40 | Prototype menampilkan nilai sample 45/52/38 untuk tiga label | Seluruh angka harus berasal dari satu initial-state config | Sinkronkan sample values dengan game data sebelum implementasi |
| D-06 | Reward and completion | GDD mengusulkan reward/progression; detail perlu konsisten | Prototype menambahkan 60 Koin Eco saat complete() | Reward harus diberikan satu kali setelah mission completion tervalidasi | Unit test agar tidak ada reward ganda |
| D-07 | Screen naming | GDD memakai nama misi Inggris | Figma UI menggunakan label Bahasa Indonesia | Pakai stable internal ID Inggris, UI Bahasa Indonesia | Gunakan ID `save-our-river`, `zero-waste-neighborhood`, `power-the-future` |

**Keputusan blocking sebelum implementation freeze:** D-01, D-02, dan D-03 harus disepakati dan disinkronkan pada dokumen domain terkait. Untuk desain visual, layout komponen harus dibuat cukup fleksibel agar perubahan angka dan jumlah pertanyaan tidak memerlukan redesign total.

## 24. Implementation Readiness Gates

### Gate A — Design baseline accepted

- Figma mempunyai design system, desktop/mobile screens, dan prototype flow utama.
- Semua screen P0 direpresentasikan.
- Status dan konten mission/district benar.
- Mismatch blocking telah dicatat dan memiliki keputusan.

### Gate B — Technical spike passed

- React dapat mount satu Phaser instance.
- Phaser render world sederhana dan menerima input.
- Phaser mengirim interaction event ke React.
- React dapat pause/resume world melalui typed bridge.
- Phaser instance dibersihkan saat unmount tanpa duplicate listener.

### Gate C — Mission 01 vertical slice passed

- Save Our River dapat dimainkan dari briefing sampai report.
- Materi, keputusan, budget, impact, challenge, journal, dan progress tersambung.
- Hasil keputusan konsisten dengan simulation engine.
- Tidak ada bug kritis dalam alur misi.

Jangan membangun seluruh tiga misi sebelum Gate C lulus.

## 25. Change Management

Setiap perubahan desain yang memengaruhi domain behavior harus memperbarui dokumen terkait:

- perubahan tujuan/fitur → PRD;
- perubahan gameplay, mission rules, reward → GDD;
- perubahan learning outcomes, source, assessment → Education Framework;
- perubahan state ownership, data model, event bridge → Technical Architecture;
- perubahan urutan fase atau exit criteria → Development Roadmap;
- perubahan token, screen, component, responsive, atau interaction spec → Desain_EcoQuest.md.

Catat perubahan signifikan pada Change Log. Jangan membiarkan Figma, dokumen, dan implementasi memiliki aturan yang berbeda.

## 26. References

### Project documentation

- [PRD.md](./PRD.md)
- [GDD.md](./GDD.md)
- [EDUCATION_FRAMEWORK.md](./EDUCATION_FRAMEWORK.md)
- [TECHNICAL_ARCHITECTURE.md](./TECHNICAL_ARCHITECTURE.md)
- [DEVELOPMENT_ROADMAP.md](./DEVELOPMENT_ROADMAP.md)

### Design and prototype

- [Figma Make — ECOQUEST Learning Adventure](https://www.figma.com/make/UAggLApHMNth96UvgApsCQ/ECOQUEST-Learning-Adventure?code-node-id=0-6&p=f&t=EGVBXxmmcfpjpXaW-0&fullscreen=1)
- Figma Make prototype note: `docs/ECOQUEST-prototype.md` (available in the Figma Make project snapshot, not yet a tracked repository file)

### External standards and platform references

- [United Nations — Sustainable Development Goals](https://sdgs.un.org/goals)
- [UN SDG 4](https://sdgs.un.org/goals/goal4)
- [UN SDG 6](https://sdgs.un.org/goals/goal6)
- [UN SDG 7](https://sdgs.un.org/goals/goal7)
- [UN SDG 11](https://sdgs.un.org/goals/goal11)
- [UN SDG 12](https://sdgs.un.org/goals/goal12)
- [UN SDG 13](https://sdgs.un.org/goals/goal13)
- [React Documentation](https://react.dev/learn)
- [Phaser Documentation](https://docs.phaser.io/)
- [Vite Guide](https://vite.dev/guide/)
- [Zustand Documentation](https://zustand.docs.pmnd.rs/)

## 27. Change Log

| Version | Date | Changes |
|---|---|---|
| 1.0 | 28 Nov 2026 | Initial design specification based on repository documentation and the selected Figma Make prototype |

---

**Document owner:** ECOQUEST project team  
**Design principle:** React presents the learning experience, Phaser presents the playable world, and the simulation engine owns the rules.
