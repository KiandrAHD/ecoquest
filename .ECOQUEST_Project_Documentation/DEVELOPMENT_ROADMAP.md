# ECOQUEST — Development Roadmap

> **Product:** ECOQUEST: The Future Is in Your Hands  
> **Version:** 1.0 — Competition MVP  
> **Status:** Flexible execution plan  
> **Last updated:** 28 November 2026

---

## 1. Roadmap Philosophy

Roadmap ini menggunakan **fase, dependency, milestone, dan exit criteria**, bukan jadwal harian yang kaku. Progres dapat lebih cepat atau lebih lambat sesuai kesibukan, waktu luang, hambatan teknis, serta hasil pengujian.

Prinsip pelaksanaannya:

1. Selesaikan satu fase berdasarkan acceptance criteria sebelum berpindah ke fase berikutnya.
2. Catat status dan blocker setiap kali sesi kerja selesai.
3. Kerjakan P0 terlebih dahulu; P1 hanya setelah core game stabil.
4. Jika waktu berkurang, potong fitur opsional—jangan mengorbankan alur utama dan kualitas edukasi.
5. Sisakan waktu khusus untuk testing, deployment, video, dan submission.

## 2. Competition Deadline and Internal Buffer

Berdasarkan halaman kompetisi yang diberikan pengguna, batas pengumpulan proyek tercantum pada:

**3 Januari 2027, pukul 23.59 WIB.**

Informasi tanggal harus diperiksa kembali pada dashboard peserta sebelum submit. Dokumen ini menetapkan target internal agar proyek dan video sudah siap **sebelum hari terakhir**, idealnya paling lambat 2 Januari 2027. Jangan menjadikan pukul 23.59 sebagai target kerja.

## 3. Milestone Overview

| Milestone | Outcome | Exit gate |
|---|---|---|
| M0 — Product Foundation | Dokumen dan scope terkunci | PRD, GDD, Education Framework, Architecture, Roadmap direview |
| M1 — Technical Spike | React dan Phaser berjalan bersama | Satu scene Phaser tampil di React; event bridge diuji |
| M2 — Vertical Slice | Satu potongan misi lengkap | Satu alur discover-learn-decide-experience-reflect dapat dimainkan |
| M3 — Core Game Complete | Ketiga misi inti tersedia | Semua P0 gameplay dan konten inti berfungsi |
| M4 — Education Complete | Assessment dan learning report berjalan | Pre-test, post-test, feedback, dan Decision Journal valid |
| M5 — Beta Validation | Playtest dan perbaikan selesai | Tidak ada bug kritis yang diketahui; temuan playtest ditangani |
| M6 — Release Candidate | Build publik dan video siap | Link stabil, build diuji, video 1–5 menit siap |
| M7 — Submission | Pengumpulan selesai | Bukti submission/link disimpan |

## 4. Phase 0 — Product Foundation

**Goal:** Menetapkan batas produk dan kesepakatan desain sebelum coding.

### Tasks

- [ ] Review dan setujui `PRD.md`.
- [ ] Review dan setujui `GDD.md`.
- [ ] Review dan setujui `EDUCATION_FRAMEWORK.md`.
- [ ] Review dan setujui `TECHNICAL_ARCHITECTURE.md`.
- [ ] Review `DEVELOPMENT_ROADMAP.md` dan tetapkan cara melacak progres.
- [ ] Finalisasi user flow dan daftar layar.
- [ ] Finalisasi tiga learning outcomes per misi.
- [ ] Tentukan art direction, palet warna, dan asset style.
- [ ] Tentukan versi Phaser melalui technical spike singkat.

### Deliverables

- Dokumen v1 yang konsisten.
- Backlog P0/P1.
- Wireframe atau low-fidelity UI flow.
- Keputusan dependency yang dipin.

### Exit criteria

Tidak ada fitur P0 yang belum dipahami tujuan, input, output, dan acceptance criteria-nya.

## 5. Phase 1 — Technical Spike and Visual Prototype

**Goal:** Membuktikan React, Phaser, TypeScript, dan Vite dapat berjalan bersama sebelum sistem game dibangun.

### Tasks

- [ ] Buat project React + TypeScript + Vite.
- [ ] Pasang dan pin dependency.
- [ ] Buat komponen `GameCanvas`.
- [ ] Render satu Phaser scene sederhana.
- [ ] Uji event dari Phaser ke React.
- [ ] Uji command dari React ke Phaser.
- [ ] Pastikan Phaser instance dihancurkan saat komponen unmount.
- [ ] Buat main menu dan layout responsif awal.
- [ ] Tampilkan placeholder world map dan karakter.

### Deliverables

- Prototype web berjalan secara lokal.
- Phaser canvas tampil di React.
- Event bridge satu arah dua arah teruji.
- Basic responsive layout.

### Exit criteria

Tidak ada duplikasi Phaser instance, event listener bocor, atau crash saat berpindah halaman/merender ulang.

## 6. Phase 2 — Core Game Foundation

**Goal:** Membangun game state, navigasi, dan interaksi dunia.

### Tasks

- [ ] Buat world scene Nusantara Valley.
- [ ] Implementasi karakter dan kontrol desktop.
- [ ] Implementasi kontrol sentuh atau fallback mobile yang layak.
- [ ] Buat interactable objects.
- [ ] Buat mission state dan objective tracking.
- [ ] Buat indikator kota dan Eco Coins.
- [ ] Buat Zustand store.
- [ ] Buat simulation engine berbasis pure functions.
- [ ] Buat unit tests untuk budget, clamp, dan decision validation.
- [ ] Buat LocalStorage adapter dengan schema version.

### Deliverables

- Pemain dapat bergerak dan berinteraksi.
- Misi dapat dimulai dan objective dapat ditandai selesai.
- Keputusan mengubah state secara konsisten.
- Progres dapat disimpan dan dimuat.

### Exit criteria

Satu skenario sederhana dapat dimainkan dan diuji dari awal sampai keputusan diterapkan.

## 7. Phase 3 — Vertical Slice: Mission 01

**Goal:** Menyelesaikan satu misi dari awal hingga laporan sebagai standar implementasi dua misi berikutnya.

### Tasks

- [ ] Buat briefing Save Our River.
- [ ] Implementasi eksplorasi dan tiga titik petunjuk.
- [ ] Implementasi materi kualitas air.
- [ ] Implementasi mini-game identifikasi sumber pencemaran.
- [ ] Implementasi decision cards.
- [ ] Implementasi dampak simulasi dan penjelasan.
- [ ] Implementasi Decision Journal.
- [ ] Implementasi Impact Report.
- [ ] Uji misi pada pengguna internal.

### Deliverables

Satu misi utuh dengan alur discover-learn-decide-experience-reflect.

### Exit criteria

Pemain yang belum mengetahui ECOQUEST dapat menyelesaikan misi dengan bantuan minimal dan dapat menjelaskan apa yang dipelajari.

## 8. Phase 4 — Complete the Three Missions

**Goal:** Mengadaptasi pola vertical slice ke misi sampah dan energi.

### Tasks

- [ ] Implementasi Mission 02 — Zero Waste Neighborhood.
- [ ] Implementasi mini-game pemilahan sampah.
- [ ] Implementasi Mission 03 — Power the Future.
- [ ] Implementasi mini-game energi.
- [ ] Tambahkan unlock/progression antar-misi.
- [ ] Tambahkan konten dan sumber edukasi untuk seluruh misi.
- [ ] Uji seluruh misi secara berurutan.

### Deliverables

Tiga misi inti lengkap dan konsisten.

### Exit criteria

Semua misi dapat diselesaikan, progres antar-misi tersimpan, dan tidak ada blocker pada alur utama.

## 9. Phase 5 — Education and Assessment Integration

**Goal:** Menjadikan pembelajaran dapat diamati dan dievaluasi.

### Tasks

- [ ] Finalisasi pertanyaan pre-test.
- [ ] Finalisasi pertanyaan post-test dengan learning outcomes yang sama.
- [ ] Implementasi assessment scoring.
- [ ] Implementasi feedback untuk jawaban.
- [ ] Implementasi Learning Report.
- [ ] Implementasi SDG Explorer jika P0 sudah stabil.
- [ ] Implementasi badge/XP jika waktu memungkinkan.
- [ ] Review fakta, bahasa, referensi, dan label nilai simulasi.

### Deliverables

- Pre-test dan post-test.
- Learning Report.
- Decision Journal.
- Sumber konten edukasi.

### Exit criteria

Skor dihitung dari jawaban aktual; hasil belajar tidak dibuat-buat; konten dapat ditelusuri sumbernya.

## 10. Phase 6 — QA, Playtesting, and Improvement

**Goal:** Memastikan game mudah dipahami, stabil, dan mempunyai bukti uji awal.

### Tasks

- [ ] Jalankan unit tests.
- [ ] Jalankan integration tests.
- [ ] Lakukan full playthrough dari landing sampai post-test.
- [ ] Uji mouse dan keyboard.
- [ ] Uji layar mobile dan kontrol touch.
- [ ] Uji reload pada beberapa titik progres.
- [ ] Uji data LocalStorage yang kosong atau rusak.
- [ ] Lakukan playtest eksploratif kepada 5–10 pelajar bila memungkinkan.
- [ ] Catat pre-test/post-test dan feedback tanpa membuka identitas pribadi.
- [ ] Perbaiki bug berdasarkan severity.
- [ ] Periksa lisensi dan sumber asset.

### Bug severity

| Severity | Example | Release rule |
|---|---|---|
| Critical | Game tidak bisa dimulai; progress korup; misi tidak bisa selesai | Wajib diperbaiki |
| High | Fitur utama tidak bekerja pada target browser/device | Wajib diperbaiki atau fitur dinonaktifkan dengan aman |
| Medium | Layout/animasi/feedback bermasalah tetapi alur masih berjalan | Perbaiki jika memengaruhi pemahaman atau UX |
| Low | Detail kosmetik kecil | Boleh masuk backlog setelah prioritas utama |

### Exit criteria

Tidak ada bug critical yang diketahui. Temuan playtest utama sudah ditangani atau dicatat sebagai keterbatasan.

## 11. Phase 7 — Release Candidate and Competition Submission

**Goal:** Menyiapkan versi publik dan demonstrasi kompetisi.

### Tasks

- [ ] Jalankan production build.
- [ ] Deploy ke Vercel.
- [ ] Tes tautan dalam private/incognito window.
- [ ] Tes tautan pada desktop dan mobile.
- [ ] Periksa semua gambar, audio, font, dan route.
- [ ] Siapkan data/demo flow yang mudah dipresentasikan.
- [ ] Rekam video presentasi berdurasi 1–5 menit.
- [ ] Pastikan video memperlihatkan gameplay nyata.
- [ ] Periksa dashboard kompetisi dan aturan file/link.
- [ ] Submit sebelum deadline.
- [ ] Simpan bukti pengumpulan dan salinan final build.

### Recommended video sequence

1. 0:00–0:25 — Problem hook.
2. 0:25–0:55 — Introduce ECOQUEST and its learning purpose.
3. 0:55–2:35 — Demonstrate one complete mission and decision consequence.
4. 2:35–3:25 — Show education, SDG mapping, and learning report.
5. 3:25–4:00 — Explain technology and close.

Target durasi sekitar 4 menit, tetap sesuai rentang 1–5 menit yang tercantum pada halaman lomba.

## 12. Flexible Progress Tracking

Gunakan status berikut pada seluruh backlog:

- `[ ]` Not started
- `[/]` In progress
- `[x]` Done
- `[!]` Blocked
- `[-]` Dropped / moved out of scope

Setiap kali sesi kerja selesai, catat:

```text
Date:
Phase:
Completed:
Current blocker:
Next smallest action:
Scope change (if any):
```

Pilih **next smallest action** agar sesi berikutnya mudah dimulai meskipun waktu kerja terbatas.

## 13. Scope Control if Schedule Slips

Jika pengerjaan lebih lambat dari rencana:

1. Hentikan penambahan fitur baru.
2. Pertahankan tiga misi, tetapi sederhanakan ukuran map dan jumlah objek.
3. Pertahankan learning module, decision feedback, dan assessment.
4. Gunakan animasi dan asset placeholder yang konsisten jika asset final belum selesai.
5. Hapus multiplayer, AI generatif, custom city, world tambahan, dan leaderboard online.
6. Kurangi variasi keputusan sebelum mengurangi kualitas feedback edukatif.
7. Prioritaskan satu misi yang sangat matang dibanding banyak fitur yang tidak selesai.

**Minimum fallback release:** satu misi lengkap yang dapat dimainkan, satu alur belajar dan refleksi yang berfungsi, serta demo yang jujur. Namun, target utama tetap tiga misi sesuai scope MVP.

## 14. Scope Expansion if Ahead of Schedule

Jika semua P0 selesai lebih cepat dan lolos QA, urutan ekspansi yang disarankan:

1. Tingkatkan feedback belajar dan Decision Journal.
2. Tambahkan SDG Explorer yang lebih informatif.
3. Tambahkan animasi perubahan lingkungan.
4. Tambahkan achievement dan badge.
5. Tambahkan aksesibilitas dan polish mobile.

Jangan mengambil fitur P2 yang mahal sebelum seluruh P0 stabil.

## 15. Definition of Done — Competition Release

- [ ] PRD, GDD, Education Framework, dan Architecture masih sesuai implementasi.
- [ ] P0 requirements selesai.
- [ ] Tiga misi dapat dimainkan dari awal sampai akhir.
- [ ] Seluruh keputusan memperbarui state secara benar.
- [ ] Setiap misi menyertakan materi, feedback, dan refleksi.
- [ ] Pre-test dan post-test berfungsi.
- [ ] Learning Report menghitung hasil aktual.
- [ ] Semua angka simulasi diberi konteks sebagai nilai permainan.
- [ ] Progres tersimpan atau pengguna diberi informasi keterbatasan penyimpanan.
- [ ] Deployment dapat diakses dan telah diuji.
- [ ] Tidak ada bug critical yang diketahui.
- [ ] Video kompetisi berdurasi 1–5 menit.
- [ ] Link dan video berhasil dikirim pada dashboard lomba.

## 16. Change Log

| Version | Date | Changes |
|---|---|---|
| 1.0 | 28 Nov 2026 | Initial flexible milestone roadmap for competition MVP |

---

**Reminder:** Roadmap ini tidak mengharuskan semua fase selesai pada tanggal tertentu selain deadline kompetisi. Kecepatan fase menyesuaikan ketersediaan waktu; exit criteria dan deadline submission tetap menjadi pengendali utama.
