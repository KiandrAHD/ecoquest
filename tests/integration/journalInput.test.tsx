import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { act, cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { JournalDialog } from "@/features/journal/JournalDialog";
import { useAppStore } from "@/stores/appStore";
import { useGameStore } from "@/stores/gameStore";
import { createDefaultDomainState } from "@/services/storage/gameSave";

/**
 * Regression coverage for the journal typing bug. The reflection textarea must
 * accept every character the learner types — including the letters and symbols
 * that Phaser also binds to gameplay (`A`, `W`, `S`, `D`, `E`, space) — plus
 * multiline input, selection, and Ctrl+A. The Phaser-side suspension is covered
 * by `tests/unit/keyboardFocusGuard.test.ts`; these tests prove the React form
 * itself is not the bottleneck.
 */

const SAMPLE = "Air bersih, sampah & energi: 100% penting!\nBaris kedua W A S D E.";

function resetStores(): void {
  useAppStore.getState().resetSession();
  useGameStore.setState({ ...createDefaultDomainState(), saveStatus: "idle", lastSavedAt: null, hydrated: true });
  localStorage.clear();
}

function openJournal(): void {
  act(() => {
    useAppStore.getState().selectMission("save-our-river");
    useAppStore.getState().openJournalAtReflection();
  });
}

beforeEach(() => {
  resetStores();
});

afterEach(() => {
  cleanup();
  resetStores();
});

describe("Journal reflection input", () => {
  it("menerima seluruh huruf, spasi, simbol, dan baris baru", async () => {
    const user = userEvent.setup();
    openJournal();
    render(<JournalDialog />);

    const textarea = screen.getByLabelText(/tulis refleksi/i);
    await user.click(textarea);
    await user.type(textarea, SAMPLE);

    expect((textarea as HTMLTextAreaElement).value).toBe(SAMPLE);
  });

  it("mendukung Ctrl+A lalu menimpa isi (select-all tetap berfungsi)", async () => {
    const user = userEvent.setup();
    openJournal();
    render(<JournalDialog />);

    const textarea = screen.getByLabelText(/tulis refleksi/i) as HTMLTextAreaElement;
    await user.click(textarea);
    await user.type(textarea, "awal");
    await user.keyboard("{Control>}a{/Control}");
    await user.keyboard("akhir");

    expect(textarea.value).toBe("akhir");
  });

  it("mendukung backspace dan delete", async () => {
    const user = userEvent.setup();
    openJournal();
    render(<JournalDialog />);

    const textarea = screen.getByLabelText(/tulis refleksi/i) as HTMLTextAreaElement;
    await user.click(textarea);
    await user.type(textarea, "Air bersih{Backspace}");
    expect(textarea.value).toBe("Air bersi");

    await user.keyboard("{Home}{Delete}");
    expect(textarea.value).toBe("ir bersi");
  });

  it("tetap terbuka dan menampilkan syarat yang belum lengkap", async () => {
    const user = userEvent.setup();
    openJournal();
    render(<JournalDialog />);

    const textarea = screen.getByLabelText(/tulis refleksi/i);
    await user.click(textarea);
    await user.type(textarea, "Refleksi sebelum investigasi selesai.");
    await user.click(screen.getByRole("button", { name: /simpan refleksi/i }));

    expect(useGameStore.getState().reflections).toHaveLength(1);
    await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent(/misi belum selesai/i));
    expect(useAppStore.getState().journalOpen).toBe(true);
  });

  it("menyimpan refleksi nyata ke store setelah menekan Simpan Refleksi", async () => {
    const user = userEvent.setup();
    openJournal();
    render(<JournalDialog />);

    const textarea = screen.getByLabelText(/tulis refleksi/i);
    await user.click(textarea);
    await user.type(textarea, "Saya belajar memilah sampah.");

    await user.click(screen.getByRole("button", { name: /simpan refleksi/i }));

    const reflections = useGameStore.getState().reflections;
    expect(reflections).toHaveLength(1);
    expect(reflections[0]).toMatchObject({
      missionId: "save-our-river",
      text: "Saya belajar memilah sampah.",
    });
  });

  it("textarea dinonaktifkan saat tidak ada misi aktif", () => {
    act(() => {
      useAppStore.getState().openJournal();
    });
    render(<JournalDialog />);

    expect(screen.getByLabelText(/tulis refleksi/i)).toBeDisabled();
  });
});