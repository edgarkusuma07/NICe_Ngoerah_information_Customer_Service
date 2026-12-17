"use client";

import { useActionState, useTransition } from "react";
import { PasswordInput } from "@/components/password-input";
import { useKegiatan } from "@/components/kegiatan-provider";
import { tambahPengguna, ubahPengguna, type PenggunaState } from "./actions";

type P = { id: string; nama: string; email: string; peran: "admin" | "staf"; bidang: "hukum" | "humas" | null; aktif: boolean };

export function DaftarPengguna({ list, meId }: { list: P[]; meId: string }) {
  const [state, action, pending] = useActionState<PenggunaState, FormData>(tambahPengguna, {});
  const [, start] = useTransition();
  const { toast } = useKegiatan();
  const ubah = (id: string, x: { aktif?: boolean; peran?: "admin" | "staf" }) =>
    start(async () => {
      const r = await ubahPengguna(id, x);
      toast(r.ok ? "Perubahan disimpan" : (r.error ?? "Gagal"));
    });

  return (
    <section className="view">
      <div className="grid">
        <div className="card s8">
          <div className="hd"><div><h3>Akun divisi</h3><p className="sub">{list.length} pengguna</p></div></div>
          <div className="scroll">
            <table className="rtab">
              <thead><tr><th>Nama</th><th>Email</th><th>Bidang</th><th>Peran</th><th>Status</th><th /></tr></thead>
              <tbody>
                {list.map((u) => (
                  <tr key={u.id}>
                    <td><b>{u.nama}</b></td>
                    <td>{u.email}</td>
                    <td>{u.bidang === "hukum" ? "Hukum" : u.bidang === "humas" ? "Humas" : "—"}</td>
                    <td>
                      {u.id === meId ? (
                        <span className="peran admin">Admin</span>
                      ) : (
                        <select className="sel" value={u.peran} onChange={(e) => ubah(u.id, { peran: e.target.value as P["peran"] })} aria-label={`Peran ${u.nama}`}>
                          <option value="staf">Staf</option>
                          <option value="admin">Admin</option>
                        </select>
                      )}
                    </td>
                    <td><span className={`peran ${u.aktif ? "admin" : "off"}`}>{u.aktif ? "Aktif" : "Non-aktif"}</span></td>
                    <td>
                      {u.id !== meId && (
                        <button className="btn ghost mini" onClick={() => ubah(u.id, { aktif: !u.aktif })}>
                          {u.aktif ? "Nonaktifkan" : "Aktifkan"}
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
        <div className="card s4">
          <div className="hd"><div><h3>Tambah pengguna</h3><p className="sub">Akun langsung bisa dipakai masuk</p></div></div>
          <form className={`fm ${pending ? "pending" : ""}`} action={action}>
            {state.error && <div className="err" role="alert">{state.error}</div>}
            {state.ok && <div className="err" style={{ background: "var(--g1)", color: "var(--g7)" }}>{state.ok}</div>}
            <label>Nama<input name="nama" required maxLength={80} /></label>
            <label>Email<input name="email" type="email" required /></label>
            <label>Password awal<PasswordInput name="password" required minLength={8} autoComplete="new-password" /></label>
            <div className="row">
              <label>Bidang<select name="bidang" defaultValue=""><option value="">—</option><option value="hukum">Hukum</option><option value="humas">Humas</option></select></label>
              <label>Peran<select name="peran" defaultValue="staf"><option value="staf">Staf</option><option value="admin">Admin</option></select></label>
            </div>
            <button className="btn" disabled={pending}>{pending ? "Menyimpan…" : "Buat akun"}</button>
          </form>
        </div>
      </div>
    </section>
  );
}
