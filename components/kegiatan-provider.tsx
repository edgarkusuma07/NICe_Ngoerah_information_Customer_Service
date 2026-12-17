"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState, useTransition } from "react";
import { hapusKegiatan, pulihkanKegiatan, setSelesai } from "@/app/actions/kegiatan";
import { Icon } from "@/components/icon";
import { awal, KegiatanForm, type Preset } from "@/components/kegiatan-form";
import { sekarangWita, type Kegiatan } from "@/lib/kegiatan";

type Ctx = {
  /** "YYYY-MM-DD HH:MM" WITA, diperbarui tiap menit; dipakai untuk status Terlambat. */
  stamp: string;
  today: string;
  bukaForm: (k: Kegiatan | null, preset?: Preset) => void;
  toggle: (k: Kegiatan) => void;
  hapus: (k: Kegiatan) => void;
  toast: (pesan: string) => void;
};

const C = createContext<Ctx | null>(null);
export const useKegiatan = () => {
  const c = useContext(C);
  if (!c) throw new Error("useKegiatan di luar KegiatanProvider");
  return c;
};

export function KegiatanProvider({ stampAwal, children }: { stampAwal: string; children: React.ReactNode }) {
  const [stamp, setStamp] = useState(stampAwal);
  const [form, setForm] = useState<{ k: Kegiatan | null; preset?: Preset; n: number } | null>(null);
  const [toastState, setToast] = useState<{ pesan: string; undo?: Kegiatan } | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const [, start] = useTransition();

  useEffect(() => {
    const t = setInterval(() => setStamp(sekarangWita().stamp), 30000);
    return () => clearInterval(t);
  }, []);
  useEffect(() => {
    if (!form) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setForm(null);
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, [form]);

  const toast = useCallback((pesan: string, undo?: Kegiatan) => {
    setToast({ pesan, undo });
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setToast(null), 4500);
  }, []);

  const value: Ctx = {
    stamp,
    today: stamp.slice(0, 10),
    bukaForm: (k, preset) => setForm((f) => ({ k, preset, n: (f?.n ?? 0) + 1 })),
    toggle: (k) =>
      start(async () => {
        const r = await setSelesai(k.id, !k.selesai);
        toast(r.ok ? (k.selesai ? "Ditandai belum selesai" : "Ditandai selesai") : r.error);
      }),
    hapus: (k) =>
      start(async () => {
        const r = await hapusKegiatan(k.id);
        if (r.ok) toast("Kegiatan dihapus", k);
        else toast(r.error);
      }),
    toast: (p) => toast(p),
  };

  function urungkan() {
    const k = toastState?.undo;
    if (!k) return;
    setToast(null);
    start(async () => {
      const r = await pulihkanKegiatan({ ...k });
      toast(r.ok ? "Kegiatan dikembalikan" : r.error);
    });
  }

  return (
    <C.Provider value={value}>
      {children}
      {form && (
        <div className="modal show" role="dialog" aria-modal="true" aria-labelledby="mTitle" onClick={(e) => e.target === e.currentTarget && setForm(null)}>
          <div className="card">
            <button className="nb x" aria-label="Tutup" onClick={() => setForm(null)}>
              <Icon name="x" />
            </button>
            <h3 id="mTitle" style={{ marginBottom: 18 }}>
              {form.k ? "Edit kegiatan" : "Tambah kegiatan"}
            </h3>
            <KegiatanForm
              key={form.n}
              nilai={awal(form.k, form.preset, stamp.slice(0, 10))}
              onSaved={(p) => {
                setForm(null);
                toast(p);
              }}
              onCancel={() => setForm(null)}
            />
          </div>
        </div>
      )}
      <div className={`toast ${toastState ? "show" : ""}`} role="status">
        <span>{toastState?.pesan}</span>
        {toastState?.undo && <button onClick={urungkan}>Urungkan</button>}
      </div>
    </C.Provider>
  );
}
