# ECOQUEST — Playtest Guide (Phase 6.9)

> Status: **materials prepared; real-world testing PENDING** until 5–10 students complete it. No participant data is recorded in this document.
>
> Companion sheets: [`OBSERVATION_SHEET.md`](./OBSERVATION_SHEET.md) · [`FEEDBACK_QUESTIONNAIRE.md`](./FEEDBACK_QUESTIONNAIRE.md) · [`PLAYTEST_REPORT_TEMPLATE.md`](./PLAYTEST_REPORT_TEMPLATE.md) · legacy protocol: [`PLAYTEST_PROTOCOL.md`](./PLAYTEST_PROTOCOL.md)

## 1. Tujuan pengujian

Mengukur apakah pemain pertama kali dapat:

1. Menyelesaikan keenam misi berurutan tanpa bantuan pengamat.
2. Memahami arah berikutnya pada setiap tahap (khususnya Misi 05 — Power the Future).
3. Memahami konsep edukasi di balik tiap misi.
4. Menggunakan kontrol keyboard, mouse, dan sentuh tanpa kehilangan progres saat refresh.
5. Menyelesaikan pre-test, post-test, dan membaca Learning Report / City Report.

## 2. Peserta dan etika

- Target: 5–10 pelajar usia sasaran game (12–18 tahun), belum pernah memainkan EcoQuest.
- Gunakan **kode anonim** peserta (mis. `P01`), bukan nama, NIS, email, atau foto.
- Izin orang tua/wali dan persetujuan peserta mengikuti kebijakan sekolah/penyelenggara.
- Peserta boleh berhenti kapan saja tanpa konsekuensi.
- Jangan mengarahkan peserta ke jawaban; hanya beri bantuan bila mereka benar-benar terjebak dan catat sebagai *assistance request*.

## 3. Perangkat dan sesi

- Perangkat: desktop/laptop dan minimal satu perangkat sentuh (tablet/ponsel) untuk verifikasi kontrol sentuh.
- Browser modern (Chrome/Edge/Firefox/Safari terbaru) dengan LocalStorage aktif.
- Durasi target: 60–90 menit per peserta untuk enam misi; bila waktu sekolah terbatas, prioritaskan Misi 01–02 plus satu misi tengah dan catat cakupan di lembar observasi. Jangan klaim enam misi selesai bila tidak dimainkan.
- Mode: think-aloud ringan (“katakan apa yang kamu cari/ragukan”) tanpa interupsi kecuali peserta meminta bantuan.

## 4. Urutan sesi

1. **Persiapan**: catat kode peserta, jenis perangkat, resolusi/browser, dan versi build (commit). Bersihkan data lama atau gunakan profil browser baru.
2. **Pre-test**: minta peserta menjawab 11 soal satu per satu; catat waktu mulai/selesai dan kebingungan (jangan nilai di depan peserta).
3. **Mulai dari nol**: landing → main menu → world map → Distrik Sungai. Jangan loncat ke misi lain.
4. **Enam misi berurutan**:
   1. Save Our River (Distrik Sungai)
   2. Zero Waste Neighborhood (Distrik Pasar)
   3. Clean Water Lessons (Distrik Pendidikan)
   4. Grow the Green (Distrik Hijau)
   5. Power the Future (Distrik Energi)
   6. Circular City (Distrik Waste)
5. **Putaran regresi terencana** (sesuai izin): setelah satu misi selesai, refresh halaman satu kali dan pastikan progres kembali; coba buka misi terkunci dan catat bahwa akses ditolak.
6. **Post-test**: setelah Misi 06 dan City Report, peserta menjawab post-test 11 soal.
7. **Learning Report + City Report**: minta peserta membaca hasil dan menjelaskan dengan kata sendiri arti skor/ending.
8. **Wawancara singkat**: gunakan kuesioner umpan balik.

## 5. Checklist penyelesaian per misi

Untuk tiap misi, centang hanya bila benar-benar diamati selesai oleh peserta:

- [ ] Briefing dibaca/ditutup.
- [ ] Spawn dan area bermain dapat dipahami.
- [ ] Semua objective wajib ditemukan (petunjuk arah/panah/label).
- [ ] Dialog NPC dibaca.
- [ ] Materi belajar dibuka dan diselesaikan.
- [ ] Mini-game dimainkan; jawaban benar/salah dan feedback dipahami.
- [ ] Keputusan kota diterapkan (biaya dan dampak terlihat).
- [ ] Konsekuensi dunia terlihat setelah keputusan.
- [ ] Refleksi Jurnal ditulis.
- [ ] Misi selesai satu kali, reward masuk satu kali, misi berikutnya terbuka.
- [ ] Refresh halaman tidak mengulang reward atau menghilangkan progres.

Khusus Misi 05, tambahkan:

- [ ] Penanda tujuan berikutnya selalu terlihat/dapat dibaca.
- [ ] Rute dari spawn ke panel surya dan warga dapat diikuti tanpa bantuan.
- [ ] Peserta dapat menyebutkan langkah berikutnya setelah tiap objective.

## 6. Kriteria observasi

Catat per misi:

- **Waktu** mulai–selesai.
- **Completion**: selesai / tidak selesai / dibantu penuh.
- **Assistance**: jumlah dan jenis bantuan (navigasi, kontrol, bahasa, bug).
- **Kebingungan**: titik layar/teks yang membuat peserta berhenti >30 detik.
- **Kesalahan**: salah klik berulang, salah jawab mini-game, salah pilih keputusan.
- **Kontrol**: keyboard/mouse/sentuh yang sulit dipakai.
- **Pemahaman**: peserta dapat mengulang konsep misi dengan kata sendiri (ya/parsial/tidak).

## 7. Metrik yang dilaporkan

Agregat saja (tanpa data pribadi):

- Mission completion rate per misi dan keseluruhan.
- Median dan rentang waktu per misi.
- Jumlah assistance requests per misi.
- Jumlah peserta yang tersesat di navigasi >1 menit.
- Skor pre/post rata-rata, median gain, dan distribusi per tema (air, sampah, energi, SDG).
- Proporsi peserta yang mampu menjelaskan ≥1 konsep per misi.
- Kepuasan (skala kuesioner) dan defect containment: critical=0 untuk lulus.

## 8. Format laporan bug

Setiap bug memakai format:

```text
Bug ID            : PT-YYYYMMDD-### (kode peserta bukan nama)
Severity          : Critical / High / Medium / Low
Build/commit      : <hash atau versi>
Perangkat/browser : <jenis + resolusi>
Misi/langkah      : <langkah reproduksi bernomor>
Expected          : <hasil yang diharapkan>
Actual            : <hasil aktual>
Evidence          : <screenshot/log, tanpa data pribadi>
Workaround        : <ada/tidak, jelaskan singkat>
```

Severity guide:

- **Critical**: tidak bisa mulai/selesai, progres hilang, reward ganda, crash, save korup.
- **High**: misi berikutnya terkunci salah, konsekuensi tidak tampil, kontrol sentuh menghalangi.
- **Medium**: bingung navigasi, teks ambigu, layout tertutup sebagian.
- **Low**: kosmetik yang tidak menghalangi penyelesaian.

## 9. Analisis umpan balik

1. Pisahkan **temuan** (fakta observasi) dari **interpretasi**.
2. Kelompokkan ke: navigasi, kontrol, bahasa/teks, mini-game, keputusan, refleksi, teknis.
3. Prioritaskan bug Critical/High sebelum klaim release.
4. Laporkan kutipan anonim bila relevan; jangan ubah makna kutipan.
5. Bila hasil tidak memenuhi ambang, tulis perbaikan dan ulangi pengujian pada build berikutnya.
6. Simpan skor mentah hanya sebagai kode anonim + skor; jangan simpan identitas.

## 10. Status

- [ ] 5–10 peserta direkrut.
- [ ] Sesi dijalankan.
- [ ] `OBSERVATION_SHEET.md` per peserta terisi.
- [ ] `FEEDBACK_QUESTIONNAIRE.md` terisi.
- [ ] `PLAYTEST_REPORT_TEMPLATE.md` dilengkapi menjadi laporan nyata.
- [ ] Tindak lanjut bug Critical/High selesai dan diverifikasi ulang.

Sampai semua kotak tercentang dari sesi nyata, status playtesting manusia tetap **PENDING/BLOCKED**, bukan selesai.
