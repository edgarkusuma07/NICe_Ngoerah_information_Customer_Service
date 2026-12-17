"use client";

import { useState, useTransition } from "react";
import { simpanKegiatan } from "@/app/actions/kegiatan";
import { Icon } from "@/components/icon";
import { KATEGORI, KATEGORI_KEYS, type KategoriKey, type Kegiatan } from "@/lib/kegiatan";

export type Preset = { tanggal?: string; mulai?: string; akhir?: string };

type State = {
  id: string; judul: string; tempat: string; tanggal: string; mulai: string; akhir: string;
  sampaiSelesai: boolean; kategori: KategoriKey; keterangan: string; catatan: string; selesai: boolean;
};

export function awal(k: Kegiatan | null, preset: Preset | undefined, tanggalBawaan: string): State {
  return {
    id: k?.id ?? "",
    judul: k?.judul ?? "",
    tempat: k?.tempat ?? "",
    tanggal: k?.tanggal ?? preset?.tanggal ?? tanggalBawaan,
    mulai: k?.mulai ?? preset?.mulai ?? "08:00",
    akhir: k?.akhir ?? preset?.akhir ?? "10:00",
    sampaiSelesai: k?.sampaiSelesai ?? false,
    kategori: k?.kategori ?? "rapat",
    keterangan: k?.keterangan ?? "",
    catatan: k?.catatan ?? "",
    selesai: k?.selesai ?? false,
  };
}

export function KegiatanForm({
  nilai,
  onSaved,
  onCancel,
  batalLabel = "Batal",
  fokus = true,
}: {
  nilai: State;
  onSaved: (pesan: string) => void;
  onCancel: () => void;
  batalLabel?: string;
  fokus?: boolean;
}) {
  const [v, setV] = useState(nilai);
  const [err, setErr] = useState("");
  const [pending, start] = useTransition();
  const set = <K extends keyof State>(k: K, x: State[K]) => setV((s) => ({ ...s, [k]: x }));

  function submit(e: React.FormEvent) {
    e.preventDefault();
    setErr("");
    start(async () => {
      try {
        const r = await simpanKegiatan(v);
        if (!r.ok) return setErr(r.error);
        onSaved(v.id ? "Kegiatan diperbarui" : "Kegiatan ditambahkan");
      } catch (x) {
        setErr(x instanceof Error ? x.message : "Gagal menyimpan.");
      }
    });
  }

  return (
    <form className={`fm ${pending ? "pending" : ""}`} onSubmit={submit}>
      {err && <div className="err" role="alert">{err}</div>}
      <label>
        Nama kegiatan
        <input required maxLength={120} value={v.judul} onChange={(e) => set("judul", e.target.value)} placeholder="mis. Review perjanjian kerja sama" autoFocus={fokus} />
      </label>
      <label>
        Lokasi / unit
        <input required maxLength={80} value={v.tempat} onChange={(e) => set("tempat", e.target.value)} placeholder="mis. Ruang rapat Direksi" />
      </label>
      <label>
        Tanggal
        <input type="date" required value={v.tanggal} onChange={(e) => set("tanggal", e.target.value)} />
      </label>
      <div className="row">
        <label>
          Mulai
          <input type="time" required value={v.mulai} onChange={(e) => set("mulai", e.target.value)} />
        </label>
        <label>
          Selesai
          <input type="time" required={!v.sampaiSelesai} disabled={v.sampaiSelesai} value={v.akhir} onChange={(e) => set("akhir", e.target.value)} />
        </label>
      </div>
      <label className="chkrow">
        <input type="checkbox" checked={v.sampaiSelesai} onChange={(e) => set("sampaiSelesai", e.target.checked)} />
        Sampai selesai (jam selesai belum pasti)
      </label>
      <label>
        Keterangan
        <input maxLength={120} value={v.keterangan} onChange={(e) => set("keterangan", e.target.value)} placeholder="mis. MC: nama petugas, tentatif, undangan" />
      </label>
      <div>
        <div style={{ fontSize: 13, fontWeight: 600, color: "#3b463f", marginBottom: 6 }}>Kategori</div>
        <div className="chips">
          {KATEGORI_KEYS.map((k) => (
            <label key={k}>
              <input type="radio" name="kategori" value={k} checked={v.kategori === k} onChange={() => set("kategori", k)} />
              <span>
                <i style={{ background: KATEGORI[k].c }} />
                {KATEGORI[k].n}
              </span>
            </label>
          ))}
        </div>
      </div>
      <label>
        Catatan
        <textarea maxLength={1000} value={v.catatan} onChange={(e) => set("catatan", e.target.value)} placeholder="Nomor surat, pihak terkait, dokumen pendukung…" />
      </label>
      <label className="chkrow">
        <input type="checkbox" checked={v.selesai} onChange={(e) => set("selesai", e.target.checked)} />
        Tandai selesai
      </label>
      <p className="sub" style={{ margin: "-8px 0 0" }}>
        Status <b>Direncanakan</b> berubah otomatis menjadi <b>Terlambat</b> bila waktu kegiatan sudah lewat dan belum ditandai selesai.
      </p>
      <div className="actions">
        <button type="button" className="btn ghost" onClick={onCancel}>
          {batalLabel}
        </button>
        <button className="btn" disabled={pending}>
          <Icon name="check" />
          {pending ? "Menyimpan…" : "Simpan"}
        </button>
      </div>
    </form>
  );
}
