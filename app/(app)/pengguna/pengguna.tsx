"use client";

import { useActionState, useEffect, useMemo, useState, useTransition } from "react";
import { Icon } from "@/components/icon";
import { PasswordInput } from "@/components/password-input";
import { useKegiatan } from "@/components/kegiatan-provider";
import { gantiPassword, hapusPengguna, tambahPengguna, ubahPengguna, type Hasil, type PenggunaState, type UbahanPengguna } from "./actions";

const namaPeran = (p: string) => (p === "admin" ? "Admin" : p === "operator" ? "Operator" : "Staf");

type P = { id: string; nama: string; email: string; peran: "admin" | "staf" | "operator"; bidang: "hukum" | "humas" | null; aktif: boolean };
type Mode = { jenis: "ubah" | "password" | "hapus"; u: P } | null;

const namaBidang = (b: P["bidang"]) => (b === "hukum" ? "Hukum" : b === "humas" ? "Humas" : "—");

/** Password acak 12 karakter tanpa huruf yang mirip (l/1, O/0). */
function buatPassword() {
  const c = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789";
  const a = crypto.getRandomValues(new Uint32Array(12));
  return Array.from(a, (n) => c[n % c.length]).join("");
}

export function DaftarPengguna({ list, meId }: { list: P[]; meId: string }) {
  const [state, action, pending] = useActionState<PenggunaState, FormData>(tambahPengguna, {});
  const [mode, setMode] = useState<Mode>(null);
  const [q, setQ] = useState("");
  const [fPeran, setFPeran] = useState("");
  const [fStatus, setFStatus] = useState("");

  const tampil = useMemo(() => {
    const s = q.trim().toLowerCase();
    return list.filter(
      (u) =>
        (!s || u.nama.toLowerCase().includes(s) || u.email.toLowerCase().includes(s)) &&
        (!fPeran || u.peran === fPeran) &&
        (!fStatus || (fStatus === "aktif") === u.aktif),
    );
  }, [list, q, fPeran, fStatus]);

  const jumlah = { admin: list.filter((u) => u.peran === "admin").length, aktif: list.filter((u) => u.aktif).length };

  return (
    <section className="view">
      <div className="grid">
        <div className="card s8">
          <div className="hd">
            <div>
              <h3>Akun divisi</h3>
              <p className="sub">
                {list.length} pengguna · {jumlah.aktif} aktif · {jumlah.admin} admin
              </p>
            </div>
          </div>
          <div className="ufilter">
            <input className="sel" placeholder="Cari nama atau email" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Cari pengguna" />
            <select className="sel" value={fPeran} onChange={(e) => setFPeran(e.target.value)} aria-label="Filter peran">
              <option value="">Semua peran</option>
              <option value="admin">Admin</option>
              <option value="staf">Staf</option>
              <option value="operator">Operator</option>
            </select>
            <select className="sel" value={fStatus} onChange={(e) => setFStatus(e.target.value)} aria-label="Filter status">
              <option value="">Semua status</option>
              <option value="aktif">Aktif</option>
              <option value="non">Non-aktif</option>
            </select>
          </div>
          <div className="scroll">
            <table className="rtab">
              <thead>
                <tr><th>Nama</th><th>Email</th><th>Bidang</th><th>Peran</th><th>Status</th><th style={{ textAlign: "right" }}>Aksi</th></tr>
              </thead>
              <tbody>
                {tampil.map((u) => (
                  <tr key={u.id}>
                    <td><b>{u.nama}</b>{u.id === meId && <span className="peran" style={{ marginLeft: 6 }}>Anda</span>}</td>
                    <td>{u.email}</td>
                    <td>{namaBidang(u.bidang)}</td>
                    <td><span className={`peran ${u.peran === "admin" ? "admin" : ""}`}>{namaPeran(u.peran)}</span></td>
                    <td><span className={`peran ${u.aktif ? "admin" : "off"}`}>{u.aktif ? "Aktif" : "Non-aktif"}</span></td>
                    <td>
                      <div className="uaksi">
                        <button className="ib" title="Ubah data" aria-label={`Ubah data ${u.nama}`} onClick={() => setMode({ jenis: "ubah", u })}><Icon name="edit" size={18} /></button>
                        <button className="ib" title="Ganti password" aria-label={`Ganti password ${u.nama}`} onClick={() => setMode({ jenis: "password", u })}><Icon name="key" size={18} /></button>
                        {u.id !== meId && (
                          <button className="ib del" title="Hapus akun" aria-label={`Hapus akun ${u.nama}`} onClick={() => setMode({ jenis: "hapus", u })}><Icon name="trash" size={18} /></button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
                {tampil.length === 0 && (
                  <tr><td colSpan={6} style={{ textAlign: "center", color: "var(--mute)", padding: 24 }}>Tidak ada pengguna yang cocok.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="card s4">
          <div className="hd"><div><h3>Tambah pengguna</h3><p className="sub">Akun langsung bisa dipakai masuk</p></div></div>
          <form className={`fm ${pending ? "pending" : ""}`} action={action}>
            {state.error && <div className="err" role="alert">{state.error}</div>}
            {state.ok && <div className="err ok">{state.ok}</div>}
            <label>Nama<input name="nama" required maxLength={80} /></label>
            <label>Email<input name="email" type="email" required /></label>
            <label>Password awal<PasswordInput name="password" required minLength={8} autoComplete="new-password" /></label>
            <div className="row">
              <label>Bidang<select name="bidang" defaultValue=""><option value="">—</option><option value="hukum">Hukum</option><option value="humas">Humas</option></select></label>
              <label>Peran<select name="peran" defaultValue="staf"><option value="staf">Staf</option><option value="operator">Operator</option><option value="admin">Admin</option></select></label>
            </div>
            <button className="btn" disabled={pending}>{pending ? "Menyimpan…" : "Buat akun"}</button>
          </form>
        </div>
      </div>

      {mode && <Dialog mode={mode} diriSendiri={mode.u.id === meId} tutup={() => setMode(null)} />}
    </section>
  );
}

function Dialog({ mode, diriSendiri, tutup }: { mode: NonNullable<Mode>; diriSendiri: boolean; tutup: () => void }) {
  const { toast } = useKegiatan();
  const [pending, start] = useTransition();
  const [error, setError] = useState("");
  const u = mode.u;

  useEffect(() => {
    const esc = (e: KeyboardEvent) => e.key === "Escape" && !pending && tutup();
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [pending, tutup]);

  const jalankan = (fn: () => Promise<Hasil>, pesan: string) =>
    start(async () => {
      setError("");
      const r = await fn();
      if (!r.ok) return setError(r.error);
      toast(pesan);
      tutup();
    });

  const judul = mode.jenis === "ubah" ? "Ubah data pengguna" : mode.jenis === "password" ? "Ganti password" : "Hapus akun";

  return (
    <div className="modal show" role="dialog" aria-modal="true" aria-label={judul} onMouseDown={(e) => e.target === e.currentTarget && !pending && tutup()}>
      <div className="card" style={{ position: "relative" }}>
        <button className="nb x" onClick={tutup} aria-label="Tutup" disabled={pending}><Icon name="x" size={18} /></button>
        <h3 style={{ margin: "0 0 4px" }}>{judul}</h3>
        <p className="sub" style={{ marginBottom: 18 }}>{u.nama} · {u.email}</p>
        {error && <div className="err" role="alert" style={{ marginBottom: 14 }}>{error}</div>}
        {mode.jenis === "ubah" && <FormUbah u={u} diriSendiri={diriSendiri} pending={pending} batal={tutup} simpan={(x) => jalankan(() => ubahPengguna(u.id, x), "Data pengguna disimpan")} />}
        {mode.jenis === "password" && <FormPassword pending={pending} batal={tutup} simpan={(pw) => jalankan(() => gantiPassword(u.id, pw), `Password ${u.nama} diganti`)} />}
        {mode.jenis === "hapus" && (
          <div className="fm">
            <p style={{ margin: 0 }}>
              Akun <b>{u.nama}</b> akan dihapus permanen dan tidak bisa masuk lagi. Kegiatan yang pernah dicatatnya tetap tersimpan, tetapi kolom &ldquo;Dicatat oleh&rdquo; menjadi kosong.
            </p>
            <p className="sub" style={{ margin: 0 }}>Jika hanya ingin menghentikan akses sementara, gunakan status Non-aktif di menu Ubah.</p>
            <div className="actions">
              <button type="button" className="btn ghost" onClick={tutup} disabled={pending}>Batal</button>
              <button type="button" className="btn bahaya" disabled={pending} onClick={() => jalankan(() => hapusPengguna(u.id), `Akun ${u.nama} dihapus`)}>
                {pending ? "Menghapus…" : "Hapus akun"}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function FormUbah({ u, diriSendiri, pending, batal, simpan }: { u: P; diriSendiri: boolean; pending: boolean; batal: () => void; simpan: (x: UbahanPengguna) => void }) {
  const [x, setX] = useState<UbahanPengguna>({ nama: u.nama, email: u.email, bidang: u.bidang ?? "", peran: u.peran, aktif: u.aktif });
  return (
    <form className={`fm ${pending ? "pending" : ""}`} onSubmit={(e) => { e.preventDefault(); simpan(x); }}>
      <label>Nama<input required maxLength={80} value={x.nama} onChange={(e) => setX({ ...x, nama: e.target.value })} autoFocus /></label>
      <label>Email<input type="email" required value={x.email} onChange={(e) => setX({ ...x, email: e.target.value })} /></label>
      <div className="row">
        <label>Bidang
          <select value={x.bidang} onChange={(e) => setX({ ...x, bidang: e.target.value as UbahanPengguna["bidang"] })}>
            <option value="">—</option><option value="hukum">Hukum</option><option value="humas">Humas</option>
          </select>
        </label>
        <label>Peran
          <select value={x.peran} disabled={diriSendiri} onChange={(e) => setX({ ...x, peran: e.target.value as UbahanPengguna["peran"] })}>
            <option value="staf">Staf</option><option value="operator">Operator</option><option value="admin">Admin</option>
          </select>
        </label>
      </div>
      <label className="chkrow">
        <input type="checkbox" checked={x.aktif} disabled={diriSendiri} onChange={(e) => setX({ ...x, aktif: e.target.checked })} />
        Akun aktif (bisa masuk ke aplikasi)
      </label>
      {diriSendiri && <p className="sub" style={{ margin: 0 }}>Peran dan status akun Anda sendiri tidak bisa diubah.</p>}
      <div className="actions">
        <button type="button" className="btn ghost" onClick={batal} disabled={pending}>Batal</button>
        <button className="btn" disabled={pending}>{pending ? "Menyimpan…" : "Simpan"}</button>
      </div>
    </form>
  );
}

function FormPassword({ pending, batal, simpan }: { pending: boolean; batal: () => void; simpan: (pw: string) => void }) {
  const [pw, setPw] = useState("");
  return (
    <form className={`fm ${pending ? "pending" : ""}`} onSubmit={(e) => { e.preventDefault(); simpan(pw); }}>
      <label>Password baru
        <PasswordInput required minLength={8} maxLength={72} autoComplete="new-password" value={pw} onChange={(e) => setPw(e.target.value)} autoFocus />
      </label>
      <button type="button" className="btn ghost mini" style={{ justifySelf: "start" }} onClick={() => setPw(buatPassword())}>Buat password acak</button>
      <p className="sub" style={{ margin: 0 }}>Minimal 8 karakter. Sampaikan password baru ke pemilik akun; catatannya ikut diperbarui di tabel kata_sandi Supabase.</p>
      <div className="actions">
        <button type="button" className="btn ghost" onClick={batal} disabled={pending}>Batal</button>
        <button className="btn" disabled={pending}>{pending ? "Menyimpan…" : "Ganti password"}</button>
      </div>
    </form>
  );
}
