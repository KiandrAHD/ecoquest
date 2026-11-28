# ECOQUEST — Game Design Document (GDD)

> **Game:** ECOQUEST: The Future Is in Your Hands  
> **Version:** 1.0 — Competition MVP  
> **Status:** Draft baseline for implementation  
> **Last updated:** 28 November 2026

---

## 1. Game Overview

| Element | Design |
|---|---|
| Genre | Educational simulation + exploration + light strategy |
| Platform | Web browser, desktop first with responsive mobile support |
| Visual style | Colorful 2D cartoon |
| Player mode | Single-player |
| Primary audience | Pelajar usia 12–18 tahun |
| Setting | Nusantara Valley, kota fiktif terinspirasi lingkungan Indonesia |
| Main theme | Sustainable development and responsible decision-making |
| Core experience | Discover → Learn → Decide → Experience → Reflect → Apply |
| Session design | Misi singkat yang dapat diselesaikan dalam satu sesi bermain |

## 2. High Concept

Pemain menjadi **Young Future Architect**, seorang pemecah masalah muda yang ditugaskan membantu Nusantara Valley menghadapi tantangan pembangunan berkelanjutan. Dengan dukungan maskot bernama **ECO**, pemain menjelajahi distrik kota, mempelajari masalah, memilih solusi, mengelola Eco Coins, dan melihat dampak keputusan dalam simulasi.

Permainan tidak memiliki satu solusi ajaib. Sebagian keputusan memerlukan biaya, waktu, atau kompromi. Tujuannya adalah membantu pemain memahami alasan di balik pilihan, bukan sekadar menemukan jawaban yang dianggap benar.

## 3. Design Pillars

1. **Learning is part of the game loop.** Pemain harus menggunakan pengetahuan untuk membuat keputusan.
2. **Consequences are visible.** Perubahan lingkungan/kota divisualisasikan dan dijelaskan.
3. **Trade-offs create thinking.** Anggaran terbatas membuat pemain mempertimbangkan prioritas.
4. **Failure is feedback.** Pilihan kurang tepat menghasilkan penjelasan dan kesempatan belajar ulang, bukan hukuman permanen.
5. **Local context matters.** Kota dan permasalahan mengambil inspirasi dari lingkungan Indonesia tanpa mengklaim mewakili satu kota nyata.

## 4. World and Setting

### 4.1 Nusantara Valley

Nusantara Valley adalah kota fiktif dengan lima distrik. Kondisi awal kota menunjukkan beberapa masalah yang saling terhubung.

| District | Identity | Main learning theme | Related SDGs |
|---|---|---|---|
| River District | Sungai, permukiman, saluran air | Kualitas air dan pengolahan limbah | 6, 11, 12 |
| Market District | Pasar dan area warga | Sampah, pemilahan, pengurangan limbah | 11, 12 |
| Education District | Sekolah dan ruang belajar | Literasi keberlanjutan | 4 |
| Green District | Taman, pohon, ruang publik | Ruang hijau dan ketahanan kota | 11, 13 |
| Energy District | Fasilitas listrik dan bangunan | Energi terbarukan dan efisiensi | 7, 13 |

Distrik bisa digambarkan sebagai peta 2D yang terhubung. Tidak semua area perlu menjadi scene terpisah; implementasi dapat menggunakan satu scene map dengan kamera dan zona interaksi.

### 4.2 Art direction

- Bentuk bangunan dan objek sederhana, membulat, dan mudah dikenali.
- Palet cerah dengan warna lingkungan, air, tanah, dan energi.
- Karakter ekspresif tetapi tidak terlalu ramai.
- Perbedaan kondisi sebelum/sesudah harus dapat dikenali tanpa hanya bergantung pada warna.
- Gunakan ikon dan label untuk menjelaskan objek interaktif.
- Hindari visual bencana yang terlalu menakutkan; sasaran pengguna mencakup pelajar usia sekolah.

## 5. Characters

### 5.1 Player — Young Future Architect

Pemain adalah karakter yang dikendalikan langsung ketika melakukan eksplorasi. Untuk MVP, gunakan satu karakter default dengan animasi dasar: idle, walk, interact, dan celebrate. Kustomisasi karakter tidak wajib.

**Gameplay role:** menjelajahi distrik, berbicara dengan NPC, memeriksa objek, dan memulai tantangan.

### 5.2 ECO — Educational Companion

ECO adalah maskot pendamping berbentuk karakter kecil bertema daun/alam dengan ekspresi ramah.

**Responsibilities:**
- memberi konteks tentang masalah;
- menyampaikan fakta dan materi pendek;
- memberi hint ketika pemain kesulitan;
- menjelaskan sebab-akibat keputusan;
- mengarahkan pemain ke refleksi.

ECO bukan chatbot generatif pada MVP. Semua dialog disimpan sebagai konten terkurasi agar stabil, konsisten, dan mudah diperiksa.

### 5.3 Supporting NPCs

Gunakan maksimal 2–3 NPC pendukung yang dapat muncul lintas misi, misalnya:

- **Bu Rani:** warga/pengelola komunitas yang menjelaskan kebutuhan lingkungan.
- **Pak Damar:** petugas fasilitas kota yang menjelaskan proses teknis secara sederhana.
- **Naya:** pelajar setempat yang mengajak pemain melakukan tantangan edukasi.

Nama dan peran dapat diganti saat penulisan naskah. NPC bukan representasi orang nyata.

## 6. Core Gameplay Loop

```text
Explore district
   ↓
Discover a problem
   ↓
Open mission briefing
   ↓
Learn the relevant concept
   ↓
Inspect evidence / complete mini-game
   ↓
Choose a solution within budget
   ↓
Apply decision to simulation
   ↓
Observe consequences
   ↓
Write / select reflection
   ↓
Receive mission report and reward
   ↓
Unlock next mission
```

## 7. Controls and Interaction

### Desktop

- WASD atau arrow keys: menggerakkan karakter.
- E atau Space: berinteraksi dengan objek terdekat.
- Mouse: memilih kartu, tombol, dan opsi keputusan pada UI.
- Escape: membuka pause/settings bila konteks memungkinkan.

### Mobile

- Virtual joystick atau directional pad.
- Tombol interaksi yang cukup besar.
- UI keputusan menggunakan tap.
- Game world harus tetap terbaca pada layar portrait/landscape; layout final diputuskan saat prototype.

### Interaction feedback

Objek interaktif harus memiliki minimal dua penanda: perubahan visual (outline/ikon/animasi) dan label atau hint teks. Jangan mengandalkan warna saja.

## 8. Game State and City Indicators

Game menggunakan empat indikator abstrak berskala 0–100:

| Indicator | Meaning in game |
|---|---|
| Environment | Kondisi lingkungan simulasi secara umum |
| Community Wellbeing | Kualitas hidup/kepuasan masyarakat dalam model permainan |
| Economy | Kestabilan aktivitas ekonomi kota dalam model permainan |
| Resource Efficiency | Efisiensi pemanfaatan sumber daya dalam model permainan |

**Important:** Keempat indikator adalah variabel simulasi game. Nilainya bukan data lapangan, bukan indeks resmi PBB, dan tidak boleh disebut sebagai ukuran riil kualitas lingkungan.

### 8.1 Initial state proposal

- Budget: 1,000 Eco Coins.
- Environment: 45/100.
- Community Wellbeing: 55/100.
- Economy: 60/100.
- Resource Efficiency: 40/100.

Angka ini adalah parameter balancing awal dan boleh diubah setelah playtesting. Semua nilai dibatasi pada rentang 0–100.

### 8.2 City score

Untuk ringkasan game, gunakan formula awal:

`City Score = 0.35 × Environment + 0.25 × Community + 0.20 × Economy + 0.20 × Resource Efficiency`

Formula ini adalah desain scoring internal, bukan metodologi ilmiah atau indikator resmi SDGs. Bobot dapat di-tuning setelah uji coba, tetapi perubahan harus dicatat.

### 8.3 Decision rules

Setiap decision option memiliki:
- `cost`: Eco Coins yang dibutuhkan;
- `deltas`: perubahan pada indikator kota;
- `explanation`: alasan perubahan;
- `tradeoff`: konsekuensi atau keterbatasan;
- `learningFeedback`: konsep yang perlu dipahami pemain.

Simulasi harus deterministik: input state dan pilihan yang sama menghasilkan output yang sama. Hindari random delta pada core learning outcomes.

## 9. Missions

### Mission 01 — Save Our River

**Tagline:** *A river is everyone's responsibility.*  
**District:** River District  
**SDG mapping:** SDG 6.3; mendukung pembelajaran SDG 11.6 dan SDG 12.5 sesuai konteks limbah.  
**Primary learning outcome:** pemain dapat mengidentifikasi sumber pencemaran dan menjelaskan mengapa pengolahan limbah serta pencegahan pencemaran penting.

**Narrative setup**  
Warga melaporkan bahwa sungai di dekat permukiman semakin kotor. Pemain diminta mencari sumber masalah sebelum memilih tindakan.

**Mission steps**
1. Berjalan di area sungai dan memeriksa minimal tiga objek petunjuk.
2. Membaca materi singkat mengenai kualitas air dan limbah domestik/industri.
3. Mengelompokkan sumber masalah melalui mini-game sederhana.
4. Memilih satu paket solusi.
5. Melihat perubahan visual dan indikator simulasi.
6. Menjawab pertanyaan refleksi.

**Possible solution cards**
- Wastewater Treatment Facility: biaya lebih tinggi; memberi peningkatan besar pada indikator terkait pengolahan limbah, tetapi memerlukan anggaran.
- Community Clean River Program: biaya lebih rendah; mendorong partisipasi masyarakat, tetapi tidak menggantikan pengolahan limbah yang diperlukan.
- Improved Waste Disposal: mengurangi sampah yang masuk ke sungai; dampaknya bergantung pada kepatuhan warga.

Jangan menetapkan delta final sebelum balancing. Delta disimpan di data mission agar mudah diuji.

**Mini-game:** pilih sumber pencemaran dan cocokkan tindakan pencegahan.

**Reflection prompt:** "Mengapa membersihkan sungai saja belum tentu menyelesaikan pencemaran jika sumber limbah tetap ada?"

**Completion condition:** pemeriksaan bukti selesai, materi dibaca, satu keputusan diterapkan, dan refleksi dijawab.

### Mission 02 — Zero Waste Neighborhood

**Tagline:** *Small actions, cleaner communities.*  
**District:** Market District  
**SDG mapping:** SDG 12.5 dan SDG 11.6.  
**Primary learning outcome:** pemain dapat membedakan kategori sampah yang relevan dan memilih pendekatan pencegahan, penggunaan kembali, atau daur ulang secara tepat.

**Narrative setup**  
Sampah pasar dan rumah tangga menumpuk. Warga membutuhkan sistem yang mengurangi sampah dari sumbernya, bukan hanya memindahkannya.

**Mission steps**
1. Menjelajahi pasar dan menemukan sumber sampah.
2. Mempelajari reduce, reuse, recycle, dan pemilahan dasar.
3. Menyelesaikan mini-game memilah item ke kategori yang tepat.
4. Memilih fasilitas atau program pengurangan sampah.
5. Melihat perubahan simulasi pada pengelolaan sumber daya.
6. Menulis refleksi.

**Possible solution cards**
- Community Composting: mengolah sampah organik yang sesuai menjadi kompos.
- Recycling Center: mendukung pengumpulan dan pemrosesan material yang dapat didaur ulang.
- Refill and Reuse Program: mendorong pengurangan barang sekali pakai melalui penggunaan ulang.

**Mini-game:** drag-and-drop item ke kategori. Materi harus menjelaskan bahwa aturan pemilahan dapat berbeda antarwilayah/fasilitas; game menggunakan klasifikasi sederhana untuk pembelajaran.

**Reflection prompt:** "Mengapa mengurangi sampah dari sumbernya lebih baik daripada hanya mengandalkan pembersihan setelah sampah menumpuk?"

**Completion condition:** mini-game lulus ambang yang ditetapkan, satu keputusan diterapkan, dan refleksi selesai.

### Mission 03 — Power the Future

**Tagline:** *Choose energy wisely.*  
**District:** Energy District  
**SDG mapping:** SDG 7.2 dan 7.3; mendukung SDG 13.3 melalui edukasi iklim.  
**Primary learning outcome:** pemain dapat membedakan sumber energi terbarukan dan menjelaskan peran efisiensi energi.

**Narrative setup**  
Kebutuhan energi kota meningkat. Pemain harus merencanakan kombinasi tindakan yang lebih bersih dan efisien tanpa mengabaikan kebutuhan warga.

**Mission steps**
1. Memeriksa bangunan/fasilitas dengan kebutuhan energi tinggi.
2. Mempelajari energi terbarukan dan efisiensi energi.
3. Mencocokkan sumber energi dengan karakteristik sederhananya.
4. Memilih paket solusi.
5. Melihat dampak simulasi.
6. Menyelesaikan refleksi.

**Possible solution cards**
- Solar Power Installation: menambah kontribusi energi terbarukan dalam model permainan.
- Energy-Efficient Buildings: mengurangi kebutuhan energi melalui efisiensi.
- Public Green Spaces: pilihan pendukung kualitas ruang publik dan kenyamanan kota; bukan pengganti kebijakan energi.

**Mini-game:** cocokkan skenario kebutuhan listrik dengan solusi energi/efisiensi yang relevan.

**Reflection prompt:** "Mengapa menghemat energi tetap penting meskipun kota mulai menggunakan energi terbarukan?"

**Completion condition:** materi dipelajari, mini-game selesai, solusi diterapkan, dan refleksi dijawab.

## 10. Mission Progression and Unlocks

- Mission 01 tersedia sejak awal.
- Mission 02 terbuka setelah Mission 01 selesai.
- Mission 03 terbuka setelah Mission 02 selesai.
- SDG Explorer dapat dibuka sejak awal sebagai ensiklopedia ringkas, tetapi sebagian materi dapat ditautkan dari misi.
- Pemain boleh mengulang misi untuk mencoba keputusan lain.

Urutan linear dipilih agar alur kompetisi mudah dipahami dan ruang lingkup development tetap terkendali.

## 11. Scoring and Rewards

### 11.1 Mission score proposal

Setiap misi dinilai dari tiga dimensi:

- Knowledge: 50% — akurasi jawaban/mini-game.
- Decision reasoning: 30% — kesesuaian solusi dan alasan yang dipilih.
- Reflection: 20% — kemampuan menjelaskan konsekuensi atau pembelajaran.

`Mission Score = 0.50 × Knowledge + 0.30 × Decision Reasoning + 0.20 × Reflection`

Skor ini adalah alat feedback pembelajaran dalam game. Jangan menggunakannya untuk menilai kecerdasan atau karakter pemain.

### 11.2 Rewards

- Eco Coins: sumber daya simulasi.
- XP: progres bermain.
- Badges: pengakuan atas perilaku belajar tertentu.
- Unlocks: akses misi berikutnya atau halaman informasi.

### 11.3 Example badges

| Badge | Condition |
|---|---|
| River Guardian | Menyelesaikan Save Our River |
| Waste Detective | Menyelesaikan tantangan pemilahan dengan nilai minimum |
| Energy Explorer | Menyelesaikan Power the Future |
| Thoughtful Architect | Menyelesaikan seluruh Decision Journal |
| Future Builder | Menuntaskan ketiga misi |

## 12. Win, Retry, and Fail Design

Tidak ada game over permanen. Jika pemain tidak memiliki cukup Eco Coins untuk pilihan tertentu:

- tampilkan alasan anggaran tidak mencukupi;
- berikan opsi membaca ulang materi atau meninjau pilihan;
- sediakan pilihan lain yang lebih sesuai anggaran;
- izinkan replay misi tanpa menghapus seluruh progres belajar.

Keputusan yang menghasilkan indikator kurang baik harus diikuti penjelasan dan kesempatan refleksi. Jangan mempermalukan pemain dengan pesan seperti "kamu gagal menyelamatkan dunia".

## 13. UI and Screen Flow

```text
Landing Page
  └─ Main Menu
      ├─ Start / Continue
      │   └─ Onboarding (first visit)
      │       └─ Pre-test
      │           └─ World Map
      │               └─ Mission Briefing
      │                   └─ Phaser Gameplay
      │                       └─ Learning / Decision UI
      │                           └─ Impact Report
      │                               └─ World Map
      ├─ SDG Explorer
      ├─ How to Play
      └─ Settings

After Mission 03:
  └─ Post-test
      └─ Learning Report
```

## 14. Audio and Motion

- Gunakan musik latar ringan dan efek suara sederhana untuk interaksi, keberhasilan, dan feedback.
- Audio harus opsional dan dapat dimatikan.
- Animasi lingkungan dapat berubah setelah keputusan, misalnya sungai tampak lebih bersih atau fasilitas energi aktif.
- Jangan membuat efek visual mengganggu teks edukasi.

## 15. Content and Asset Requirements

Minimum asset list:

- Player: idle, walk, interact/celebrate.
- ECO mascot: idle, talk, hint.
- NPC: minimal 2 variasi.
- Tileset/background: River, Market, Education, Green, Energy.
- Interactables: tempat sampah, saluran air, fasilitas limbah, panel surya, pohon, papan informasi.
- UI: mission card, dialog, indicator icons, decision cards, quiz assets, report charts.
- Audio: UI click, mission complete, ambient loop (opsional).

Gunakan asset orisinal, asset berlisensi yang sesuai, atau placeholder yang diganti sebelum submission. Catat sumber dan lisensi asset.

## 16. Playtesting Questions

1. Apakah pemain memahami tujuan misi tanpa dibantu?
2. Apakah pemain memahami bahwa indikator kota adalah nilai simulasi?
3. Apakah pemain dapat menjelaskan mengapa pilihannya menghasilkan konsekuensi tertentu?
4. Apakah materi edukasi cukup ringkas dan mudah dipahami?
5. Apakah kontrol karakter dan interaksi mudah ditemukan?
6. Apakah pemain mengetahui langkah berikutnya?
7. Apakah pemain dapat membedakan fakta edukasi dan aturan game?

## 17. References

- SDG 4: https://sdgs.un.org/goals/goal4
- SDG 6: https://sdgs.un.org/goals/goal6
- SDG 7: https://sdgs.un.org/goals/goal7
- SDG 11: https://sdgs.un.org/goals/goal11
- SDG 12: https://sdgs.un.org/goals/goal12
- SDG 13: https://sdgs.un.org/goals/goal13
- Phaser concepts and scenes: https://docs.phaser.io/phaser/concepts/scenes

---

**Design note:** Semua angka awal, biaya, delta, reward, dan ambang mini-game di dokumen ini merupakan parameter desain yang perlu di-tuning melalui playtesting. Angka tersebut bukan data lingkungan atau standar ilmiah.
