# 12 — OpenCode / AI Coding Agent Execution Guide

## 1. First instruction

Before editing code, read:
- `Storymode/00_AGENT_RULES.md`
- Every other Markdown file in `Storymode/`

Then inspect the actual repository. The documentation describes desired behavior; the source code defines current reality.

## 2. Required initial audit output

Ask the agent to create a report (for example `.docs/story-mode/REPOSITORY_AUDIT.md`, or another location approved by the repository conventions) containing:
- Current application architecture.
- Phaser lifecycle and scene registry.
- Existing Mission Mode scene dependencies.
- React/Phaser bridge.
- Store structure.
- Save schema and migration chain.
- Test and build commands.
- Protected files and safe extension points.
- Risk register.
- Recommended implementation sequence.

The audit must be read-only. Do not edit production source during this stage.

## 3. Implementation task format

For each phase, provide:
- Objective.
- Exact acceptance criteria from this pack.
- Files expected to change (agent may revise after audit).
- Explicit non-goals.
- Required tests.
- Mission Mode regression requirement.

The agent must report a plan before implementation if the task touches shared runtime, stores, save files, routing, or mission code.

## 4. Suggested initial OpenCode prompt

```text
Baca seluruh dokumentasi dalam folder Storymode/ dari repository EcoQuest.
Dokumen 00_AGENT_RULES.md adalah aturan wajib dan memiliki prioritas tertinggi.

Untuk tahap pertama, JANGAN mengubah kode apa pun. Lakukan audit repository secara menyeluruh:
- pahami arsitektur React, Phaser, Zustand, TypeScript, dan lifecycle game;
- identifikasi scene dan sistem Mission Mode yang sudah berjalan;
- telusuri store, save schema, versioning, migration, dan seluruh data progression;
- telusuri event bridge React ↔ Phaser;
- identifikasi test, lint, typecheck, build, dan CI;
- tentukan extension point yang aman untuk Story Mode.

Mission Mode adalah fitur yang dilindungi. Jangan rewrite, rename, replace,
atau mengubah perilaku mission scene, MissionId, objective, reward, unlock,
dan save data yang sudah ada.

Buat laporan audit yang berisi fakta dengan referensi path dan simbol kode,
arsitektur saat ini, protected files, risiko integrasi, rancangan folder
Story Mode yang disesuaikan dengan repository aktual, test plan, dan urutan fase.
Bedakan fakta yang ditemukan dari rekomendasi.

Setelah audit selesai, berhenti dan tunggu persetujuan sebelum implementasi.
```

## 5. Suggested phase execution prompt

```text
Implementasikan hanya Phase [N] dari Storymode/11_IMPLEMENTATION_ROADMAP.md.

Sebelum coding:
1. Baca ulang aturan wajib dan dokumen terkait.
2. Periksa kode aktual dan git status.
3. Tampilkan rencana perubahan, daftar file, risiko, dan test yang akan dijalankan.

Batasan:
- Jangan mengubah perilaku Mission Mode.
- Jangan memakai MissionId untuk Story Mode.
- Jangan memakai atau menimpa state story Mission Mode.
- Jangan melakukan refactor tidak terkait.
- Jangan membuat Phaser.Game instance kedua tanpa bukti teknis dan persetujuan.

Setelah coding:
1. Jalankan test terarah.
2. Jalankan typecheck, lint, dan build sesuai scripts repository.
3. Jalankan regression test Mission Mode yang relevan.
4. Periksa git diff dan pastikan tidak ada perubahan tidak disengaja.
5. Perbarui dokumentasi jika implementasi mengubah keputusan teknis.
6. Buat commit hanya jika perubahan dan pemeriksaan memenuhi kriteria.

Laporkan file berubah, hasil test aktual, dampak terhadap Mission Mode,
risiko tersisa, dan hash commit jika commit berhasil.
```

## 6. Stop conditions

The agent must stop and ask for approval if:
- It must modify a protected Mission Mode file to proceed.
- Save migration could discard or reinterpret existing data.
- It discovers multiple competing Phaser lifecycle owners.
- Existing tests fail before changes and the cause is unclear.
- Required art/content decisions are not approved.
- It needs to introduce a new dependency or major architectural refactor.
- The requested phase cannot be completed without violating a non-negotiable rule.

## 7. Definition of done per task

A task is done only when:
- Acceptance criteria are met.
- Relevant tests pass.
- Mission Mode regression is assessed and passed where applicable.
- No unintentional changes remain in the diff.
- Documentation reflects the final implementation.
- The agent reports limitations honestly.
