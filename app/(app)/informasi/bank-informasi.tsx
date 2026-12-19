"use client";

import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { Icon } from "@/components/icon";
import { useKegiatan } from "@/components/kegiatan-provider";
import { fmtD } from "@/lib/kegiatan";
import {
  hapusInfo, simpanArtikel, simpanKategori, simpanPengumuman, simpanUnit,
  type Hasil, type InputArtikel, type InputKategori, type InputPengumuman, type InputUnit,
} from "./actions";

type Kategori = { id: string; nama: string; urutan: number };
type Artikel = {
  id: string; kategori_id: string | null; judul: string; jawaban: string; kata_kunci: string; sumber: string;
  perlu_cek: boolean; updated_at: string; oleh: string | null;
};
type Unit = { id: string; nama: string; lokasi: string; telepon: string; pic: string; jam_layanan: string; keterangan: string };
type Pengumuman = { id: string; isi: string; mulai: string; sampai: string; penting: boolean };

type Mode =
  | { jenis: "artikel"; x: Artikel | null }
  | { jenis: "unit"; x: Unit | null }
  | { jenis: "pengumuman"; x: Pengumuman | null }
  | { jenis: "kategori" }
  | { jenis: "hapus"; tabel: "artikel" | "unit" | "pengumuman"; id: string; nama: string }
  | null;

/** Huruf kecil tanpa tanda baca/aksen, untuk pencarian yang longgar. */
const norm = (s: string) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, " ").trim();

function cocok(teksUtama: string, teksLain: string, kata: string[]) {
  if (!kata.length) return 1;
  const a = norm(teksUtama), b = norm(teksLain);
  let skor = 0;
  for (const k of kata) {
    if (a.includes(k)) skor += 3;
    else if (b.includes(k)) skor += 1;
    else return 0;
  }
  return skor;
}

/** Ubah URL di dalam teks menjadi tautan. */
function Tautan({ teks }: { teks: string }) {
  const bagian = teks.split(/(https?:\/\/[^\s)]+)/g);
  return (
    <>
      {bagian.map((b, i) =>
        /^https?:\/\//.test(b) ? <a key={i} href={b} target="_blank" rel="noreferrer">{b}</a> : <span key={i}>{b}</span>,
      )}
    </>
  );
}

const tglPendek = (iso: string) => fmtD(iso.slice(0, 10));

export function BankInformasi({
  belumSiap, kelola, hari, kategori, artikel, unit, pengumuman,
}: {
  belumSiap: boolean; kelola: boolean; hari: string;
  kategori: Kategori[]; artikel: Artikel[]; unit: Unit[]; pengumuman: Pengumuman[];
}) {
  const { toast } = useKegiatan();
  const [q, setQ] = useState("");
  const [tab, setTab] = useState<"info" | "unit">("info");
  const [fKat, setFKat] = useState<string>("");
  const [buka, setBuka] = useState<string | null>(null);
  const [mode, setMode] = useState<Mode>(null);
  const cari = useRef<HTMLInputElement>(null);

  // "/" untuk langsung mengetik di kotak pencarian, Esc untuk mengosongkan.
  useEffect(() => {
    const f = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (e.key === "/" && !/INPUT|TEXTAREA|SELECT/.test(t.tagName)) {
        e.preventDefault();
        cari.current?.focus();
      }
    };
    window.addEventListener("keydown", f);
    return () => window.removeEventListener("keydown", f);
  }, []);

  const namaKat = useMemo(() => new Map(kategori.map((k) => [k.id, k.nama])), [kategori]);
  const kata = useMemo(() => norm(q).split(" ").filter(Boolean), [q]);

  const hasilInfo = useMemo(
    () =>
      artikel
        .map((a) => ({ a, s: cocok(`${a.judul} ${a.kata_kunci}`, `${a.jawaban} ${namaKat.get(a.kategori_id ?? "") ?? ""}`, kata) }))
        .filter((r) => r.s > 0)
        .sort((x, y) => y.s - x.s)
        .map((r) => r.a),
    [artikel, kata, namaKat],
  );
  const tampilInfo = fKat ? hasilInfo.filter((a) => (fKat === "-" ? !a.kategori_id : a.kategori_id === fKat)) : hasilInfo;
  const hasilUnit = useMemo(
    () => unit.filter((u) => cocok(u.nama, `${u.lokasi} ${u.pic} ${u.keterangan} ${u.telepon}`, kata) > 0),
    [unit, kata],
  );
  const hitungKat = (id: string) => hasilInfo.filter((a) => (id === "-" ? !a.kategori_id : a.kategori_id === id)).length;
  const tanpaKat = hitungKat("-");

  const salin = async (teks: string, pesan = "Disalin") => {
    try {
      await navigator.clipboard.writeText(teks);
      toast(pesan);
    } catch {
      toast("Gagal menyalin");
    }
  };

  if (belumSiap) {
    return (
      <section className="view">
        <div className="card">
          <h3>Bank Informasi belum siap</h3>
          <p className="sub">
            Tabel Bank Informasi belum ada di database. Jalankan file migrasi <code>supabase/migrations/20261219000100_bank_informasi.sql</code> di Supabase SQL Editor, lalu muat ulang halaman ini.
          </p>
        </div>
      </section>
    );
  }

  return (
    <section className="view bi">
      {(pengumuman.length > 0 || kelola) && (
        <div className="umum">
          {pengumuman.map((p) => {
            const nanti = p.mulai > hari;
            return (
              <div key={p.id} className={`umum-i ${p.penting ? "penting" : ""} ${nanti ? "nanti" : ""}`}>
                <Icon name="bell" size={18} />
                <div className="umum-t">
                  <b><Tautan teks={p.isi} /></b>
                  <small>
                    {nanti ? `Mulai tampil ${fmtD(p.mulai)} · ` : ""}
                    {p.mulai === p.sampai ? fmtD(p.mulai) : `${fmtD(p.mulai)} – ${fmtD(p.sampai)}`}
                  </small>
                </div>
                {kelola && (
                  <div className="uaksi">
                    <button className="ib" onClick={() => setMode({ jenis: "pengumuman", x: p })} aria-label="Ubah pengumuman"><Icon name="edit" size={16} /></button>
                    <button className="ib del" onClick={() => setMode({ jenis: "hapus", tabel: "pengumuman", id: p.id, nama: "pengumuman ini" })} aria-label="Hapus pengumuman"><Icon name="trash" size={16} /></button>
                  </div>
                )}
              </div>
            );
          })}
          {kelola && pengumuman.length === 0 && <p className="sub" style={{ margin: 0 }}>Belum ada pengumuman aktif.</p>}
          {kelola && (
            <button className="btn ghost mini" onClick={() => setMode({ jenis: "pengumuman", x: null })}>
              <Icon name="plus" size={16} />Pengumuman
            </button>
          )}
        </div>
      )}

      <div className="card bi-cari">
        <div className="bi-input">
          <Icon name="search" />
          <input
            ref={cari}
            type="search"
            value={q}
            onChange={(e) => { setQ(e.target.value); setBuka(null); }}
            onKeyDown={(e) => e.key === "Escape" && setQ("")}
            placeholder="Ketik pertanyaan pengunjung, mis. jam besuk, BPJS, poli mata…"
            aria-label="Cari informasi"
            autoFocus
          />
          {!q && <kbd>/</kbd>}
        </div>
        <div className="bi-bar">
          <div className="seg" role="tablist">
            <button role="tab" aria-selected={tab === "info"} className={tab === "info" ? "on" : ""} onClick={() => setTab("info")}>
              <Icon name="info" size={16} />Informasi <span>{hasilInfo.length}</span>
            </button>
            <button role="tab" aria-selected={tab === "unit"} className={tab === "unit" ? "on" : ""} onClick={() => setTab("unit")}>
              <Icon name="phone" size={16} />Direktori unit <span>{hasilUnit.length}</span>
            </button>
          </div>
          <div className="sp" />
          {kelola && tab === "info" && (
            <>
              <button className="btn ghost mini" onClick={() => setMode({ jenis: "kategori" })}><Icon name="tag" size={16} />Kategori</button>
              <button className="btn mini" onClick={() => setMode({ jenis: "artikel", x: null })}><Icon name="plus" size={16} />Informasi</button>
            </>
          )}
          {kelola && tab === "unit" && (
            <button className="btn mini" onClick={() => setMode({ jenis: "unit", x: null })}><Icon name="plus" size={16} />Unit</button>
          )}
        </div>
      </div>

      {tab === "info" ? (
        <div className="bi-grid">
          <div className="card bi-kat">
            <button className={!fKat ? "on" : ""} onClick={() => setFKat("")}>Semua <span>{hasilInfo.length}</span></button>
            {kategori.map((k) => (
              <button key={k.id} className={fKat === k.id ? "on" : ""} onClick={() => setFKat(k.id)}>
                {k.nama} <span>{hitungKat(k.id)}</span>
              </button>
            ))}
            {tanpaKat > 0 && <button className={fKat === "-" ? "on" : ""} onClick={() => setFKat("-")}>Tanpa kategori <span>{tanpaKat}</span></button>}
          </div>

          <div className="bi-list">
            {tampilInfo.map((a) => {
              const terbuka = buka === a.id || (kata.length > 0 && tampilInfo.length <= 3);
              return (
                <article key={a.id} className={`card qa ${terbuka ? "open" : ""}`}>
                  <button className="qa-h" onClick={() => setBuka(buka === a.id ? null : a.id)} aria-expanded={terbuka}>
                    <div>
                      <b>{a.judul}</b>
                      <small>
                        {namaKat.get(a.kategori_id ?? "") ?? "Tanpa kategori"}
                        {a.perlu_cek && <span className="peran off" style={{ marginLeft: 8 }}>Perlu dicek</span>}
                      </small>
                    </div>
                    <Icon name="down" size={18} />
                  </button>
                  {terbuka && (
                    <div className="qa-b">
                      <div className="jawab"><Tautan teks={a.jawaban} /></div>
                      <div className="qa-f">
                        <small>
                          Diperbarui {tglPendek(a.updated_at)}{a.oleh ? ` oleh ${a.oleh}` : ""}
                          {a.sumber && <> · Sumber: <Tautan teks={a.sumber} /></>}
                        </small>
                        <div className="sp" />
                        <button className="btn ghost mini" onClick={() => salin(a.jawaban, "Jawaban disalin")}><Icon name="copy" size={16} />Salin</button>
                        {kelola && (
                          <>
                            <button className="ib" onClick={() => setMode({ jenis: "artikel", x: a })} aria-label="Ubah informasi"><Icon name="edit" size={16} /></button>
                            <button className="ib del" onClick={() => setMode({ jenis: "hapus", tabel: "artikel", id: a.id, nama: a.judul })} aria-label="Hapus informasi"><Icon name="trash" size={16} /></button>
                          </>
                        )}
                      </div>
                    </div>
                  )}
                </article>
              );
            })}
            {tampilInfo.length === 0 && (
              <div className="card empty">
                {artikel.length === 0
                  ? kelola ? "Belum ada informasi. Klik “+ Informasi” untuk menambahkan." : "Belum ada informasi. Hubungi Humas untuk mengisi Bank Informasi."
                  : <>Tidak ada informasi yang cocok dengan “{q}”.{hasilUnit.length > 0 && <> Ada <button className="lnk" onClick={() => setTab("unit")}>{hasilUnit.length} unit</button> yang cocok di direktori.</>}</>}
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="bi-unit">
          {hasilUnit.map((u) => (
            <div key={u.id} className="card unit">
              <div className="hd" style={{ marginBottom: 8 }}>
                <div><h3>{u.nama}</h3>{u.lokasi && <p className="sub"><Icon name="pin" size={14} /> {u.lokasi}</p>}</div>
                <div className="sp" />
                {kelola && (
                  <div className="uaksi">
                    <button className="ib" onClick={() => setMode({ jenis: "unit", x: u })} aria-label="Ubah unit"><Icon name="edit" size={16} /></button>
                    <button className="ib del" onClick={() => setMode({ jenis: "hapus", tabel: "unit", id: u.id, nama: u.nama })} aria-label="Hapus unit"><Icon name="trash" size={16} /></button>
                  </div>
                )}
              </div>
              <dl>
                {u.telepon && <><dt>Telepon/ekst.</dt><dd><b>{u.telepon}</b> <button className="lnk" onClick={() => salin(u.telepon, "Nomor disalin")}>salin</button></dd></>}
                {u.pic && <><dt>PIC</dt><dd>{u.pic}</dd></>}
                {u.jam_layanan && <><dt>Jam layanan</dt><dd>{u.jam_layanan}</dd></>}
                {u.keterangan && <><dt>Keterangan</dt><dd><Tautan teks={u.keterangan} /></dd></>}
              </dl>
            </div>
          ))}
          {hasilUnit.length === 0 && (
            <div className="card empty">{unit.length === 0 ? "Direktori unit masih kosong." : `Tidak ada unit yang cocok dengan “${q}”.`}</div>
          )}
        </div>
      )}

      {mode && <Dialog mode={mode} kategori={kategori} hari={hari} tutup={() => setMode(null)} />}
    </section>
  );
}

function Dialog({ mode, kategori, hari, tutup }: { mode: NonNullable<Mode>; kategori: Kategori[]; hari: string; tutup: () => void }) {
  const { toast } = useKegiatan();
  const [pending, start] = useTransition();
  const [error, setError] = useState("");

  useEffect(() => {
    const esc = (e: KeyboardEvent) => e.key === "Escape" && !pending && tutup();
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [pending, tutup]);

  const jalankan = (fn: () => Promise<Hasil>, pesan: string, tetapBuka = false) =>
    start(async () => {
      setError("");
      const r = await fn();
      if (!r.ok) return setError(r.error);
      toast(pesan);
      if (!tetapBuka) tutup();
    });

  const judul = {
    artikel: "x" in mode && mode.x ? "Ubah informasi" : "Tambah informasi",
    unit: "x" in mode && mode.x ? "Ubah unit" : "Tambah unit",
    pengumuman: "x" in mode && mode.x ? "Ubah pengumuman" : "Tambah pengumuman",
    kategori: "Kategori informasi",
    hapus: "Hapus data",
  }[mode.jenis];

  const aksi = { pending, batal: tutup };

  return (
    <div className="modal show" role="dialog" aria-modal="true" aria-label={judul} onMouseDown={(e) => e.target === e.currentTarget && !pending && tutup()}>
      <div className={`card ${mode.jenis === "artikel" ? "lebar" : ""}`} style={{ position: "relative" }}>
        <button className="nb x" onClick={tutup} aria-label="Tutup" disabled={pending}><Icon name="x" size={18} /></button>
        <h3 style={{ margin: "0 0 18px" }}>{judul}</h3>
        {error && <div className="err" role="alert" style={{ marginBottom: 14 }}>{error}</div>}
        {mode.jenis === "artikel" && (
          <FormArtikel {...aksi} x={mode.x} kategori={kategori} simpan={(v) => jalankan(() => simpanArtikel(mode.x?.id ?? null, v), "Informasi disimpan")} />
        )}
        {mode.jenis === "unit" && <FormUnit {...aksi} x={mode.x} simpan={(v) => jalankan(() => simpanUnit(mode.x?.id ?? null, v), "Unit disimpan")} />}
        {mode.jenis === "pengumuman" && (
          <FormPengumuman {...aksi} x={mode.x} hari={hari} simpan={(v) => jalankan(() => simpanPengumuman(mode.x?.id ?? null, v), "Pengumuman disimpan")} />
        )}
        {mode.jenis === "kategori" && (
          <KelolaKategori
            kategori={kategori}
            pending={pending}
            simpan={(id, v) => jalankan(() => simpanKategori(id, v), "Kategori disimpan", true)}
            hapus={(k) => jalankan(() => hapusInfo("kategori", k.id), `Kategori ${k.nama} dihapus`, true)}
          />
        )}
        {mode.jenis === "hapus" && (
          <div className="fm">
            <p style={{ margin: 0 }}>Hapus <b>{mode.nama}</b>? Data yang dihapus tidak bisa dikembalikan.</p>
            <div className="actions">
              <button type="button" className="btn ghost" onClick={tutup} disabled={pending}>Batal</button>
              <button type="button" className="btn bahaya" disabled={pending} onClick={() => jalankan(() => hapusInfo(mode.tabel, mode.id), "Data dihapus")}>
                {pending ? "Menghapus…" : "Hapus"}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function Tombol({ pending, batal, label = "Simpan" }: { pending: boolean; batal: () => void; label?: string }) {
  return (
    <div className="actions">
      <button type="button" className="btn ghost" onClick={batal} disabled={pending}>Batal</button>
      <button className="btn" disabled={pending}>{pending ? "Menyimpan…" : label}</button>
    </div>
  );
}

function FormArtikel({ x, kategori, pending, batal, simpan }: { x: Artikel | null; kategori: Kategori[]; pending: boolean; batal: () => void; simpan: (v: InputArtikel) => void }) {
  const [v, setV] = useState<InputArtikel>({
    kategori_id: x?.kategori_id ?? kategori[0]?.id ?? null,
    judul: x?.judul ?? "", jawaban: x?.jawaban ?? "", kata_kunci: x?.kata_kunci ?? "", sumber: x?.sumber ?? "", perlu_cek: x?.perlu_cek ?? false,
  });
  return (
    <form className={`fm ${pending ? "pending" : ""}`} onSubmit={(e) => { e.preventDefault(); simpan(v); }}>
      <label>Pertanyaan / judul
        <input required maxLength={160} value={v.judul} onChange={(e) => setV({ ...v, judul: e.target.value })} placeholder="mis. Jam besuk pasien rawat inap" autoFocus />
      </label>
      <label>Kategori
        <select value={v.kategori_id ?? ""} onChange={(e) => setV({ ...v, kategori_id: e.target.value || null })}>
          <option value="">Tanpa kategori</option>
          {kategori.map((k) => <option key={k.id} value={k.id}>{k.nama}</option>)}
        </select>
      </label>
      <label>Jawaban
        <textarea required maxLength={4000} rows={8} style={{ height: "auto" }} value={v.jawaban} onChange={(e) => setV({ ...v, jawaban: e.target.value })} placeholder="Tulis jawaban yang bisa langsung dibacakan atau dikirim ke pengunjung." />
      </label>
      <label>Kata kunci tambahan <span className="sub" style={{ fontWeight: 400 }}>(pisahkan dengan koma; membantu pencarian)</span>
        <input maxLength={300} value={v.kata_kunci} onChange={(e) => setV({ ...v, kata_kunci: e.target.value })} placeholder="mis. jenguk, kunjungan, besuk" />
      </label>
      <label>Sumber <span className="sub" style={{ fontWeight: 400 }}>(tautan atau nama dokumen)</span>
        <input maxLength={300} value={v.sumber} onChange={(e) => setV({ ...v, sumber: e.target.value })} placeholder="https://rsngoerah.go.id/…" />
      </label>
      <label className="chkrow">
        <input type="checkbox" checked={v.perlu_cek} onChange={(e) => setV({ ...v, perlu_cek: e.target.checked })} />
        Tandai &ldquo;Perlu dicek&rdquo; (informasi belum dipastikan)
      </label>
      <Tombol pending={pending} batal={batal} />
    </form>
  );
}

function FormUnit({ x, pending, batal, simpan }: { x: Unit | null; pending: boolean; batal: () => void; simpan: (v: InputUnit) => void }) {
  const [v, setV] = useState<InputUnit>({
    nama: x?.nama ?? "", lokasi: x?.lokasi ?? "", telepon: x?.telepon ?? "", pic: x?.pic ?? "", jam_layanan: x?.jam_layanan ?? "", keterangan: x?.keterangan ?? "",
  });
  const set = (k: keyof InputUnit) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setV({ ...v, [k]: e.target.value });
  return (
    <form className={`fm ${pending ? "pending" : ""}`} onSubmit={(e) => { e.preventDefault(); simpan(v); }}>
      <label>Nama unit<input required maxLength={100} value={v.nama} onChange={set("nama")} autoFocus /></label>
      <label>Lokasi<input maxLength={150} value={v.lokasi} onChange={set("lokasi")} placeholder="mis. Gedung Lobby Utama, lantai 1" /></label>
      <div className="row">
        <label>Telepon / ekstensi<input maxLength={100} value={v.telepon} onChange={set("telepon")} /></label>
        <label>PIC<input maxLength={100} value={v.pic} onChange={set("pic")} /></label>
      </div>
      <label>Jam layanan<input maxLength={150} value={v.jam_layanan} onChange={set("jam_layanan")} placeholder="mis. Senin–Jumat 08.00–16.00 WITA" /></label>
      <label>Keterangan<textarea maxLength={500} value={v.keterangan} onChange={set("keterangan")} /></label>
      <Tombol pending={pending} batal={batal} />
    </form>
  );
}

function FormPengumuman({ x, hari, pending, batal, simpan }: { x: Pengumuman | null; hari: string; pending: boolean; batal: () => void; simpan: (v: InputPengumuman) => void }) {
  const [v, setV] = useState<InputPengumuman>({ isi: x?.isi ?? "", mulai: x?.mulai ?? hari, sampai: x?.sampai ?? hari, penting: x?.penting ?? false });
  return (
    <form className={`fm ${pending ? "pending" : ""}`} onSubmit={(e) => { e.preventDefault(); simpan(v); }}>
      <label>Isi pengumuman
        <textarea required maxLength={300} value={v.isi} onChange={(e) => setV({ ...v, isi: e.target.value })} placeholder="mis. Poli Anak hari ini tutup pukul 12.00 WITA" autoFocus />
      </label>
      <div className="row">
        <label>Tampil mulai<input type="date" required value={v.mulai} onChange={(e) => setV({ ...v, mulai: e.target.value })} /></label>
        <label>Sampai<input type="date" required min={v.mulai} value={v.sampai} onChange={(e) => setV({ ...v, sampai: e.target.value })} /></label>
      </div>
      <label className="chkrow">
        <input type="checkbox" checked={v.penting} onChange={(e) => setV({ ...v, penting: e.target.checked })} />
        Penting (ditampilkan dengan warna merah)
      </label>
      <p className="sub" style={{ margin: 0 }}>Pengumuman otomatis hilang setelah tanggal &ldquo;Sampai&rdquo; lewat.</p>
      <Tombol pending={pending} batal={batal} />
    </form>
  );
}

function KelolaKategori({ kategori, pending, simpan, hapus }: {
  kategori: Kategori[]; pending: boolean;
  simpan: (id: string | null, v: InputKategori) => void; hapus: (k: Kategori) => void;
}) {
  const [baru, setBaru] = useState("");
  const [ubah, setUbah] = useState<{ id: string; nama: string } | null>(null);
  const berikut = kategori.reduce((m, k) => Math.max(m, k.urutan), 0) + 1;
  return (
    <div className="fm">
      <p className="sub" style={{ margin: 0 }}>Menghapus kategori tidak menghapus informasinya; informasi itu menjadi &ldquo;Tanpa kategori&rdquo;.</p>
      <ul className="katlist">
        {kategori.map((k) => (
          <li key={k.id}>
            {ubah?.id === k.id ? (
              <form style={{ display: "flex", gap: 8, flex: 1 }} onSubmit={(e) => { e.preventDefault(); simpan(k.id, { nama: ubah.nama, urutan: k.urutan }); setUbah(null); }}>
                <input value={ubah.nama} maxLength={60} required onChange={(e) => setUbah({ ...ubah, nama: e.target.value })} autoFocus />
                <button className="btn mini" disabled={pending}>Simpan</button>
              </form>
            ) : (
              <>
                <span style={{ flex: 1 }}>{k.nama}</span>
                <button type="button" className="ib" onClick={() => setUbah({ id: k.id, nama: k.nama })} aria-label={`Ubah ${k.nama}`}><Icon name="edit" size={16} /></button>
                <button type="button" className="ib del" disabled={pending} onClick={() => confirm(`Hapus kategori "${k.nama}"?`) && hapus(k)} aria-label={`Hapus ${k.nama}`}><Icon name="trash" size={16} /></button>
              </>
            )}
          </li>
        ))}
      </ul>
      <form style={{ display: "flex", gap: 8 }} onSubmit={(e) => { e.preventDefault(); simpan(null, { nama: baru, urutan: berikut }); setBaru(""); }}>
        <input value={baru} maxLength={60} required placeholder="Nama kategori baru" onChange={(e) => setBaru(e.target.value)} />
        <button className="btn mini" disabled={pending}><Icon name="plus" size={16} />Tambah</button>
      </form>
    </div>
  );
}
