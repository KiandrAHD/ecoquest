# ECOQUEST — Product Requirements Document (PRD)

> **Product:** ECOQUEST: The Future Is in Your Hands  
> **Document:** Product Requirements Document  
> **Version:** 1.0 — Competition MVP  
> **Status:** Draft baseline for implementation  
> **Last updated:** 28 November 2026  
> **Competition context:** Algonova Holiday Challenge 2026 — Coding, Future Innovators

---

## 1. Executive Summary

ECOQUEST adalah game edukasi berbasis web yang mengajak pelajar memahami pembangunan berkelanjutan melalui eksplorasi, simulasi kota, pengambilan keputusan, dan refleksi. Pemain berperan sebagai **Young Future Architect** yang membantu kota fiktif **Nusantara Valley** menyelesaikan masalah air, sampah, dan energi.

Produk menggunakan pendekatan **education-first**: setiap misi mempunyai tujuan belajar, materi singkat, aktivitas interaktif, konsekuensi keputusan, dan evaluasi pemahaman. Gameplay, visual, dan teknologi tetap dikembangkan dengan kualitas seimbang, tetapi keberhasilan utama produk diukur dari pengalaman belajar yang dapat dijelaskan dan diuji.

ECOQUEST dirancang sebagai **single-player web application** dengan gaya visual 2D cartoon. React menangani antarmuka aplikasi dan alur pembelajaran, sementara Phaser menangani game world dan interaksi 2D. Untuk MVP, progres disimpan secara lokal pada perangkat pengguna sehingga backend dan akun pengguna tidak menjadi ketergantungan.

## 2. Product Vision

**Vision statement**  
Membantu generasi muda memahami bahwa keputusan sehari-hari dapat memengaruhi lingkungan dan kualitas hidup masyarakat, melalui pengalaman belajar yang menyenangkan, interaktif, dan berbasis konsekuensi.

**Tagline**  
*Learn Today. Shape Tomorrow.*

**Product promise**  
Pemain tidak hanya membaca tentang masalah keberlanjutan; pemain mempelajari masalah, memilih tindakan, melihat konsekuensi dalam simulasi, lalu merefleksikan hasilnya.

## 3. Competition Context and Constraints

Berdasarkan halaman dan tangkapan layar kompetisi yang diberikan pengguna:

- Tema coding: **My World, My Code**.
- Kategori yang sesuai dengan jenjang pengguna: **Future Innovators** (SMP kelas 9 sampai SMA).
- Bentuk proyek kategori mencakup proyek bebas seperti game, web, aplikasi, chatbot, atau AI.
- Proyek dikirim bersama video penjelasan berdurasi **1–5 menit**.
- Tanggal batas pengumpulan yang terlihat pada halaman lomba: **3 Januari 2027, 23.59 WIB**.

Informasi di atas merupakan konteks dari materi kompetisi yang diberikan pengguna dan perlu diperiksa kembali pada dashboard peserta sebelum pengumpulan. Rubrik penilaian terperinci tidak diasumsikan oleh dokumen ini.

## 4. Problem Statement

Materi pembangunan berkelanjutan dapat terasa abstrak bagi pelajar ketika hanya disampaikan dalam bentuk teks atau ceramah. Pelajar mungkin mengetahui istilah seperti pencemaran air, daur ulang, energi terbarukan, atau perubahan iklim, tetapi belum tentu memahami hubungan sebab-akibat dan trade-off di balik pilihan penyelesaiannya.

ECOQUEST mencoba menjembatani kesenjangan tersebut melalui simulasi sederhana yang memungkinkan pemain:

1. menemukan masalah dalam dunia permainan;
2. mempelajari konsep yang relevan;
3. memilih satu atau beberapa solusi dengan sumber daya terbatas;
4. melihat dampak simulasi dari keputusan;
5. mengevaluasi keputusan dan pengetahuan yang diperoleh.

## 5. Target Users

### 5.1 Primary users

Pelajar berusia sekitar **12–18 tahun** yang menggunakan browser desktop atau mobile dan tertarik pada game, lingkungan, teknologi, atau pembelajaran interaktif.

### 5.2 Secondary users

- Guru atau pendamping yang ingin mencoba media pembelajaran interaktif.
- Juri kompetisi yang membutuhkan demonstrasi produk yang dapat diakses dengan cepat.
- Orang tua atau komunitas pendidikan yang ingin melihat topik keberlanjutan diperkenalkan secara menarik.

### 5.3 User needs

| User need | Product response |
|---|---|
| Memahami topik tanpa membaca materi terlalu panjang | Materi ringkas, visual, contoh, dan interaksi |
| Mengetahui apakah keputusan benar-benar berdampak | Simulasi dengan indikator yang berubah dan penjelasan sebab-akibat |
| Belajar tanpa takut gagal | Percobaan ulang, feedback, dan refleksi tanpa hukuman permanen |
| Memahami hubungan materi dengan masalah nyata | Kasus yang terinspirasi dari lingkungan Indonesia dan pemetaan SDGs |
| Memainkan game tanpa instalasi | Aplikasi web yang berjalan di browser |

## 6. Product Goals

### 6.1 Primary goals

1. Menyampaikan tiga pengalaman belajar inti: pengelolaan air, pengurangan sampah, dan energi bersih/efisiensi energi.
2. Menunjukkan hubungan antara pengetahuan, keputusan, dan konsekuensi melalui gameplay.
3. Menyediakan assessment sebelum dan sesudah bermain untuk mengamati perubahan skor pengetahuan.
4. Menyediakan demonstrasi yang stabil, mudah dipahami, dan dapat diakses juri melalui tautan publik.
5. Menjelaskan hubungan misi dengan target SDGs resmi secara akurat.

### 6.2 Success criteria

- Tiga misi inti dapat dimainkan dari awal sampai selesai.
- Setiap misi mempunyai tujuan pembelajaran, materi, keputusan, konsekuensi, dan refleksi.
- Keputusan pemain mengubah state simulasi secara konsisten dan dapat diuji.
- Pre-test dan post-test dapat diselesaikan dan hasilnya ditampilkan.
- Progres tersimpan di browser setelah halaman dimuat ulang.
- Tidak ada bug kritis yang menghalangi alur utama.
- Video demonstrasi sesuai batas durasi kompetisi yang tertera pada halaman lomba.

### 6.3 Non-goals for competition MVP

- Multiplayer atau fitur sosial real-time.
- Sistem akun, autentikasi, dan backend cloud.
- AI generatif atau chatbot eksternal.
- Peta kota berskala besar atau simulasi ilmiah penuh.
- Klaim bahwa skor game mengukur pencapaian SDGs suatu daerah.
- Simulasi ekonomi, ekologi, atau iklim dengan akurasi prediktif dunia nyata.
- Dukungan native Android/iOS; produk tetap web-based dan responsif.

## 7. Product Principles

1. **Education before decoration.** Visual dan animasi harus membantu pemahaman, bukan mengaburkan tujuan belajar.
2. **Explain every consequence.** Perubahan indikator harus disertai alasan yang dapat dipahami pemain.
3. **No fake real-world precision.** Angka game merupakan model dan unit permainan, bukan data lingkungan nyata.
4. **Small but complete.** Tiga misi yang tuntas lebih penting daripada banyak misi setengah jadi.
5. **Accessible by default.** Teks terbaca, kontrol jelas, dan interaksi utama mendukung mouse, keyboard, serta sentuhan.
6. **Evidence-aware.** Fakta edukasi mempunyai referensi; hasil playtest dilaporkan apa adanya.

## 8. Product Scope and Priorities

### P0 — Must-have for competition MVP

- Landing page dan main menu.
- Onboarding singkat dan pengenalan tujuan permainan.
- World map Nusantara Valley dengan area yang dapat dipilih.
- Satu karakter pemain/representasi pemain dan maskot ECO sebagai pemandu.
- Mission system untuk tiga misi inti.
- Learning module di setiap misi.
- Decision engine dan indikator kota.
- Minimal satu interaksi/mini-game spesifik pada setiap misi.
- Impact report dan Decision Journal.
- Pre-test dan post-test.
- Penyimpanan progres lokal.
- Desain responsif dan deployment publik.

### P1 — Should-have if schedule permits

- SDG Explorer.
- XP, level, achievement, dan badge.
- Animasi lingkungan yang berubah mengikuti state.
- Panel statistik pembelajaran sederhana.
- Opsi pengaturan audio, teks, dan kontrol.

### P2 — Out of scope unless P0/P1 are complete

- Multiple worlds atau chapter tambahan.
- Multiplayer, leaderboard online, dan cloud save.
- AI tutor generatif.
- Editor kota bebas.
- Simulasi kompleks berbasis data lingkungan live.

## 9. Functional Requirements

| ID | Requirement | Priority | Acceptance summary |
|---|---|---:|---|
| FR-01 | Main menu | P0 | Pemain dapat memulai, melanjutkan, melihat panduan, dan membuka informasi proyek |
| FR-02 | Onboarding | P0 | Pemain memahami peran, tujuan kota, dan kontrol dasar |
| FR-03 | World map | P0 | Area dan status misi ditampilkan; area yang belum terbuka memiliki penjelasan |
| FR-04 | Mission briefing | P0 | Setiap misi menjelaskan masalah, tujuan, dan kaitan SDG |
| FR-05 | Learning module | P0 | Materi ringkas, fakta, ilustrasi, dan sumber disajikan sebelum keputusan utama |
| FR-06 | Interactive gameplay | P0 | Pemain dapat menjelajah dan berinteraksi dengan objek penting |
| FR-07 | Decision system | P0 | Pemain dapat memilih solusi; biaya dan konsekuensi ditampilkan secara jelas |
| FR-08 | Simulation update | P0 | State kota berubah secara deterministik sesuai aturan keputusan |
| FR-09 | Feedback | P0 | Sistem menjelaskan mengapa indikator berubah |
| FR-10 | Knowledge assessment | P0 | Pre-test dan post-test dapat dijalankan dan dinilai |
| FR-11 | Decision Journal | P0 | Pemain mencatat atau memilih alasan keputusan dan melakukan refleksi |
| FR-12 | Impact report | P0 | Ringkasan misi, perubahan state, skor belajar, dan refleksi ditampilkan |
| FR-13 | Local persistence | P0 | Progres disimpan dan dapat dipulihkan pada browser yang sama |
| FR-14 | SDG Explorer | P1 | Pengguna dapat membuka ringkasan enam SDGs yang relevan |
| FR-15 | Achievement | P1 | Pemain memperoleh badge berdasarkan pencapaian yang didefinisikan |
| FR-16 | Settings | P1 | Pengguna dapat mengatur audio dan preferensi dasar |

## 10. Core User Journey

1. Pengguna membuka tautan ECOQUEST.
2. Pengguna melihat landing page dan memilih **Start Adventure**.
3. Pengguna membaca onboarding, lalu masuk ke Nusantara Valley.
4. Pengguna mengerjakan pre-test.
5. Pengguna memilih misi yang tersedia.
6. Pengguna menemukan masalah melalui eksplorasi.
7. Pengguna mempelajari materi singkat.
8. Pengguna memilih solusi dan melihat konsekuensinya.
9. Pengguna menyelesaikan mini-game atau tantangan pengetahuan.
10. Pengguna mengisi Decision Journal dan membaca Impact Report.
11. Pengguna melanjutkan misi berikutnya.
12. Setelah tiga misi, pengguna mengerjakan post-test dan melihat Learning Report.

## 11. Non-functional Requirements

### Performance

- Aplikasi harus dapat dimuat pada koneksi rumah/sekolah yang wajar tanpa memerlukan asset berukuran berlebihan.
- Ukuran asset gambar dan audio perlu dikompresi.
- Game harus tetap responsif pada perangkat kelas menengah yang menjadi target uji.
- Hindari proses berat yang berjalan terus-menerus jika scene tidak aktif.

### Compatibility

- Target utama: browser modern berbasis Chromium, Firefox, dan Safari versi yang masih didukung.
- Layout harus dapat digunakan pada desktop dan mobile.
- Kontrol penting harus dapat dioperasikan dengan mouse/touch; navigasi UI sedapat mungkin mendukung keyboard.

### Reliability

- Game tidak boleh membuat state ganda atau mengurangi anggaran dua kali akibat event yang terpicu berulang.
- Aksi yang mengubah state harus tervalidasi sebelum diterapkan.
- Kegagalan membaca LocalStorage harus ditangani dengan fallback ke progres baru.

### Accessibility and usability

- Gunakan kontras yang cukup, ukuran teks yang terbaca, label tombol yang jelas, dan indikator yang tidak hanya mengandalkan warna.
- Sediakan jeda/pause untuk konten yang membutuhkan waktu baca.
- Hindari animasi berlebihan; pertimbangkan opsi mengurangi gerakan jika memungkinkan.

### Privacy

- MVP tidak membutuhkan nama asli, email, nomor telepon, atau akun.
- Data progres disimpan secara lokal pada browser.
- Jangan mengirim data pengujian pemain ke layanan analitik eksternal tanpa kebutuhan dan persetujuan yang jelas.
- Jika hasil playtest dikumpulkan, gunakan persetujuan peserta/pendamping dan hindari publikasi identitas pribadi.

## 12. Educational Content Requirements

- Setiap fakta atau klaim ilmiah harus memiliki sumber yang dapat ditelusuri.
- Konten menggunakan bahasa Indonesia yang sesuai untuk pelajar usia 12–18 tahun.
- Materi membedakan fakta, rekomendasi, dan asumsi permainan.
- Pemetaan SDGs mengacu ke target resmi PBB, bukan sekadar penggunaan ikon.
- Hasil simulasi harus diberi label **nilai simulasi game**.
- Pertanyaan assessment mengukur learning outcomes yang tercantum di `EDUCATION_FRAMEWORK.md`.

## 13. Key Product Metrics

| Metric | Definition | Target for MVP |
|---|---|---|
| Mission completion | Jumlah peserta uji yang menuntaskan ketiga misi | Mayoritas peserta uji dapat menyelesaikan alur tanpa bantuan teknis |
| Learning gain | Perbedaan skor post-test dan pre-test | Diukur dan dilaporkan; tidak ditetapkan sebagai klaim sebelum uji |
| Decision understanding | Kemampuan pemain menjelaskan alasan pilihan | Terlihat melalui Decision Journal/reflection prompt |
| Usability | Hambatan yang ditemukan saat playtest | Tidak ada hambatan kritis pada alur utama |
| Stability | Bug kritis selama pengujian | 0 bug kritis yang diketahui saat rilis |

## 14. Risks and Mitigations

| Risk | Impact | Mitigation |
|---|---|---|
| Scope melebar | Misi inti tidak selesai | Kunci P0; P1/P2 hanya setelah P0 stabil |
| Asset visual terlambat | Tampilan game tidak konsisten | Gunakan art direction sederhana dan asset placeholder sementara |
| React-Phaser bridge rumit | Integrasi memakan waktu | Buat satu prototype integrasi sejak awal |
| Materi edukasi kurang akurat | Menurunkan kredibilitas | Cantumkan sumber dan lakukan review konten |
| Simulasi terlalu disederhanakan | Pemain salah memahami angka | Labeli sebagai model permainan dan jelaskan asumsi |
| Jadwal pengguna berubah | Milestone mundur | Gunakan roadmap berbasis gate, bukan jadwal harian kaku |
| Bug penyimpanan lokal | Progres hilang | Versioned save schema, fallback, dan tes reload |

## 15. Assumptions and Open Decisions

- Nama **ECOQUEST: The Future Is in Your Hands**, visual 2D cartoon, gameplay hybrid, platform web, dan education-first adalah keputusan arah proyek yang telah dipilih.
- Kota **Nusantara Valley**, maskot **ECO**, dan tiga misi merupakan rancangan produk yang disetujui sebagai baseline; detail ilustrasi dan karakter dapat disempurnakan.
- MVP single-player tanpa backend adalah keputusan untuk mengendalikan scope kompetisi.
- Versi Phaser dan dependency final dikunci saat Phase 0 technical spike dan harus disimpan dalam lockfile.
- Rubrik resmi lomba yang terperinci belum dimasukkan karena tidak tersedia dalam materi yang diberikan pada saat dokumen disusun.

## 16. Definition of Done — Product

Produk dianggap siap untuk submission ketika:

- Seluruh requirement P0 berfungsi.
- Ketiga misi dapat diselesaikan dari awal sampai akhir.
- Learning Report menampilkan nilai berdasarkan jawaban yang benar-benar diberikan.
- State simulasi konsisten dan dapat diuji.
- Aplikasi dapat diakses melalui tautan deployment.
- Tautan diuji pada minimal satu desktop dan satu perangkat mobile.
- Tidak ada placeholder penting, tombol mati, atau konten demonstrasi yang diklaim sebagai hasil nyata.
- Video presentasi 1–5 menit sudah diuji dan dapat diakses.

## 17. References

- United Nations — Sustainable Development Goals: https://sdgs.un.org/goals
- UN SDG 4 — Quality Education, termasuk Target 4.7: https://sdgs.un.org/goals/goal4
- UN SDG 6 — Clean Water and Sanitation: https://sdgs.un.org/goals/goal6
- UN SDG 7 — Affordable and Clean Energy: https://sdgs.un.org/goals/goal7
- UN SDG 11 — Sustainable Cities and Communities: https://sdgs.un.org/goals/goal11
- UN SDG 12 — Responsible Consumption and Production: https://sdgs.un.org/goals/goal12
- UN SDG 13 — Climate Action: https://sdgs.un.org/goals/goal13
- Phaser Documentation: https://docs.phaser.io/
- React Documentation: https://react.dev/learn

---

**Document owner:** ECOQUEST project team  
**Next review:** Setelah technical spike dan validasi scope P0.
