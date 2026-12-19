"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useMemo, useState, useTransition } from "react";
import { Icon } from "@/components/icon";
import { useKegiatan } from "@/components/kegiatan-provider";
import { addD, fmtD, fmtPanjang, fmtPendek, pd, ymd } from "@/lib/kegiatan";
import {
  kategoriTampil, kelompokkan, rentang, ringkas, STATUS_REKAP, topikTerbanyak, totalPerKategori,
  type DataRekap, type KategoriRekap, type PeriodeRekap, type RingkasHari,
} from "@/lib/rekap";
import { aturTopik, hapusKategoriRekap, simpanKategoriRekap, tambahAngka, ubahStatus, type AksiStatus, type InputKategoriRekap } from "./actions";

const NAMA_PERIODE: Record<PeriodeRekap, string> = { "7": "7 hari terakhir", "30": "30 hari terakhir", bulan: "Bulan ini" };

export function RekapLayanan({
  data, tgl, hari, periode, rentang: P, bisaIsi, kelola,
}: {
  data: DataRekap | null; tgl: string; hari: string; periode: PeriodeRekap; rentang: { dari: string; sampai: string };
  bisaIsi: boolean; kelola: boolean;
}) {
  const router = useRouter();
  const path = usePathname();
  const { toast } = useKegiatan();
  const [, start] = useTransition();
  // Penambahan yang belum terlihat dari server (supaya angka langsung berubah saat ditekan).
  // Disimpan bersama data asalnya: begitu data baru dari server tiba, angka sementara otomatis dibuang.
  const [tundaSt, setTundaSt] = useState<{ d: DataRekap | null; v: Record<string, number> }>({ d: data, v: {} });
  const tunda = tundaSt.d === data ? tundaSt.v : {};
  const setTunda = (f: (t: Record<string, number>) => Record<string, number>) =>
    setTundaSt((s) => ({ d: data, v: f(s.d === data ? s.v : {}) }));
  const [topikUntuk, setTopikUntuk] = useState<{ entri: string; kat: string } | null>(null);
  const [dialogKat, setDialogKat] = useState(false);
  const [sibukStatus, setSibukStatus] = useState(false);

  // Angka dari petugas lain ikut diperbarui tiap 60 detik selama halaman terbuka.
  useEffect(() => {
    const t = setInterval(() => document.visibilityState === "visible" && router.refresh(), 60_000);
    return () => clearInterval(t);
  }, [router]);
  // Pilihan topik hilang sendiri setelah 20 detik.
  useEffect(() => {
    if (!topikUntuk) return;
    const t = setTimeout(() => setTopikUntuk(null), 20_000);
    return () => clearTimeout(t);
  }, [topikUntuk]);

  const R = useMemo(() => (data ? ringkas(data) : new Map<string, RingkasHari>()), [data]);

  if (!data) {
    return (
      <section className="view">
        <div className="card">
          <h3>Rekap layanan belum siap</h3>
          <p className="sub">Tabel rekap belum ada di database. Jalankan migrasi <code>supabase/migrations/20261219000100_bank_informasi.sql</code> di Supabase SQL Editor, lalu muat ulang halaman.</p>
        </div>
      </section>
    );
  }

  const ganti = (q: Record<string, string>) => {
    const s = new URLSearchParams({ tgl, periode, ...q });
    if (s.get("tgl") === hari) s.delete("tgl");
    if (s.get("periode") === "7") s.delete("periode");
    const str = s.toString();
    router.replace(str ? `${path}?${str}` : path, { scroll: false });
  };

  const K = kategoriTampil(data);
  const hariIni = R.get(tgl)!;
  const kemarin = R.get(ymd(addD(pd(tgl), -1)));
  const angka = (id: string) => (hariIni.angka[id] ?? 0) + (tunda[id] ?? 0);
  const total = hariIni.total + Object.values(tunda).reduce((a, b) => a + b, 0);
  const selisih = total - (kemarin?.total ?? 0);
  const status = hariIni.status ?? "draft";
  const bisaUbahAngka = bisaIsi && status === "draft";

  const tekan = (k: KategoriRekap, n: number) => {
    if (n < 0 && angka(k.id) <= 0) return;
    setTunda((t) => ({ ...t, [k.id]: (t[k.id] ?? 0) + n }));
    start(async () => {
      const r = await tambahAngka(tgl, k.id, n);
      if (!r.ok) {
        setTunda((t) => ({ ...t, [k.id]: (t[k.id] ?? 0) - n }));
        toast(r.error);
        router.refresh();
        return;
      }
      if (n > 0 && k.pakai_topik && data.topik.length) setTopikUntuk({ entri: r.id, kat: k.id });
      router.refresh();
    });
  };

  const pilihTopik = (topikId: string) => {
    if (!topikUntuk) return;
    const e = topikUntuk.entri;
    setTopikUntuk(null);
    start(async () => {
      const r = await aturTopik(e, topikId);
      toast(r.ok ? "Topik dicatat" : r.error);
    });
  };

  const aksiStatus = (a: AksiStatus, pesan: string) => {
    setSibukStatus(true);
    start(async () => {
      const r = await ubahStatus(tgl, a);
      setSibukStatus(false);
      toast(r.ok ? pesan : r.error);
      if (r.ok) router.refresh();
    });
  };

  // Periode (grafik perkembangan, total kategori, topik, riwayat).
  const DP: DataRekap = { ...data, dari: P.dari, entri: data.entri.filter((e) => e.tanggal >= P.dari), harian: data.harian.filter((h) => h.tanggal >= P.dari) };
  const hariP = rentang(P.dari, P.sampai).map((t) => R.get(t)!).filter(Boolean);
  const totPeriode = hariP.reduce((a, r) => a + r.total, 0);
  const perKat = totalPerKategori(DP);
  const topik = topikTerbanyak(DP);
  const riwayat = [...hariP].reverse().filter((r) => r.total !== 0 || r.status);
  const namaKat = new Map(K.map((k) => [k.id, k.nama]));
  const nm = (id: string | null) => (id ? (data.nama[id] ?? "—") : "—");
  const h = hariIni.h;

  return (
    <section className="view rk">
      {/* ── Periode ── */}
      <div className="card rk-atas">
        <label>Tanggal rekap
          <input type="date" value={tgl} max={hari} onChange={(e) => e.target.value && ganti({ tgl: e.target.value })} />
        </label>
        <label>Tampilan perkembangan
          <select value={periode} onChange={(e) => ganti({ periode: e.target.value })}>
            {Object.entries(NAMA_PERIODE).map(([v, n]) => <option key={v} value={v}>{n}</option>)}
          </select>
        </label>
        <div className="sp" />
        {tgl !== hari && <button className="btn ghost mini" onClick={() => ganti({ tgl: hari })}>Hari ini</button>}
        {kelola && <button className="btn ghost mini" onClick={() => setDialogKat(true)}><Icon name="tag" size={16} />Kategori</button>}
        <a className="btn ghost mini" href={`/rekap/ekspor/xlsx?dari=${P.dari}&sampai=${P.sampai}`} download><Icon name="xls" size={16} />Excel</a>
        <a className="btn ghost mini" href={`/rekap/ekspor/pdf?dari=${P.dari}&sampai=${P.sampai}`} download><Icon name="pdf" size={16} />PDF</a>
      </div>

      {/* ── Ringkasan hari terpilih ── */}
      <div className="rk-ring">
        <div className="card rk-total">
          <span className="lbl">Total aktivitas · {fmtPanjang(pd(tgl))}</span>
          <b>{total}</b>
          <small>
            <span className={`pill ${selisih < 0 ? "neg" : selisih === 0 ? "flat" : ""}`}>{selisih > 0 ? `+${selisih}` : selisih}</span>{" "}
            dibanding hari sebelumnya ({kemarin?.total ?? 0})
          </small>
        </div>
        <div className="card rk-status">
          <span className="lbl">Status rekap</span>
          <b><span className={`peran ${STATUS_REKAP[status].cls}`}>{STATUS_REKAP[status].n}</span></b>
          <small>
            {status === "draft" && (hariIni.penginput.length ? `Diisi oleh ${hariIni.penginput.join(", ")}` : "Belum ada angka tercatat")}
            {status === "dikunci" && `Dikunci oleh ${nm(h?.dikunci_oleh ?? null)} · menunggu verifikasi Humas`}
            {status === "terverifikasi" && `Diverifikasi oleh ${nm(h?.diverifikasi_oleh ?? null)}`}
          </small>
          <div className="rk-aksi">
            {bisaIsi && status === "draft" && (
              <button className="btn mini" disabled={sibukStatus} onClick={() => confirm("Kunci rekap hari ini? Setelah dikunci angka tidak bisa diubah lagi kecuali dibuka oleh Humas.") && aksiStatus("kunci", "Rekap dikunci")}>
                <Icon name="key" size={16} />Kunci rekap
              </button>
            )}
            {kelola && status === "dikunci" && (
              <>
                <button className="btn mini" disabled={sibukStatus} onClick={() => aksiStatus("verifikasi", "Rekap diverifikasi")}><Icon name="check" size={16} />Verifikasi</button>
                <button className="btn ghost mini" disabled={sibukStatus} onClick={() => aksiStatus("buka", "Kunci dibuka, rekap kembali ke Draft")}>Buka kunci</button>
              </>
            )}
            {kelola && status === "terverifikasi" && (
              <button className="btn ghost mini" disabled={sibukStatus} onClick={() => aksiStatus("batal", "Verifikasi dibatalkan")}>Batalkan verifikasi</button>
            )}
          </div>
        </div>
      </div>

      {/* ── Angka per kategori, dikelompokkan ── */}
      {kelompokkan(K).map(([kel, list]) => (
        <div key={kel} className="rk-kel">
          <h4>{kel}</h4>
          <div className="rk-tiles">
            {list.map((k) => (
              <div key={k.id} className={`card tile ${!k.aktif ? "off" : ""}`}>
                <span className="nm">{k.nama}{!k.aktif && " (nonaktif)"}</span>
                <b>{angka(k.id)}</b>
                {bisaUbahAngka && k.aktif && (
                  <div className="ctl">
                    <button className="min" onClick={() => tekan(k, -1)} disabled={angka(k.id) <= 0} aria-label={`Kurangi ${k.nama}`}>−1</button>
                    <button className="plus" onClick={() => tekan(k, 1)} aria-label={`Tambah ${k.nama}`}>+1</button>
                  </div>
                )}
                {topikUntuk?.kat === k.id && (
                  <div className="topik">
                    <small>Topik yang ditanyakan?</small>
                    <div>
                      {data.topik.map((t) => <button key={t.id} onClick={() => pilihTopik(t.id)}>{t.nama}</button>)}
                      <button className="lewat" onClick={() => setTopikUntuk(null)}>Lewati</button>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      ))}
      {bisaIsi && status !== "draft" && <p className="sub" style={{ margin: 0 }}>Rekap tanggal ini sudah {STATUS_REKAP[status].n.toLowerCase()}, angka tidak bisa diubah.{kelola ? "" : " Hubungi Humas bila ada koreksi."}</p>}

      {/* ── Grafik ── */}
      <div className="grid">
        <div className="card s6">
          <div className="hd"><div><h3>Angka per kategori</h3><p className="sub">{NAMA_PERIODE[periode]} · {fmtD(P.dari)} – {fmtD(P.sampai)}</p></div></div>
          <BatangH rows={K.map((k) => ({ n: k.nama, v: perKat[k.id] ?? 0 }))} />
        </div>
        <div className="card s6">
          <div className="hd"><div><h3>Perkembangan total aktivitas</h3><p className="sub">{totPeriode} aktivitas dalam periode ini</p></div></div>
          <Garis rows={hariP.map((r) => ({ x: fmtPendek(pd(r.tanggal)), v: r.total }))} />
        </div>
        <div className="card s4">
          <div className="hd"><div><h3>Topik paling sering ditanyakan</h3><p className="sub">Dari Chat, Telepon, dan Pemberian informasi</p></div></div>
          {topik.length ? (
            <ol className="rk-topik">
              {topik.slice(0, 8).map((t) => (
                <li key={t.id}><span>{t.nama}</span><i style={{ width: `${(t.v / topik[0].v) * 100}%` }} /><b>{t.v}</b></li>
              ))}
            </ol>
          ) : <div className="empty">Belum ada topik tercatat. Pilih topik setelah menekan +1 pada Chat, Telepon, atau Pemberian informasi.</div>}
        </div>

        {/* ── Riwayat ── */}
        <div className="card s8">
          <div className="hd"><div><h3>Riwayat rekap</h3><p className="sub">{riwayat.length} hari · hanya angka agregat, tanpa data pasien</p></div></div>
          <div className="scroll">
            <table className="rtab">
              <thead><tr><th>Tanggal</th><th>Ringkasan angka</th><th style={{ textAlign: "right" }}>Total</th><th>Penginput</th><th>Status</th></tr></thead>
              <tbody>
                {riwayat.map((r) => (
                  <tr key={r.tanggal} className={r.tanggal === tgl ? "on" : ""} onClick={() => ganti({ tgl: r.tanggal })} style={{ cursor: "pointer" }}>
                    <td style={{ whiteSpace: "nowrap" }}><b>{fmtPendek(pd(r.tanggal))}</b></td>
                    <td className="ringkas">
                      {Object.entries(r.angka).filter(([, v]) => v).map(([id, v]) => `${namaKat.get(id) ?? "?"}: ${v}`).join(" · ") || "Belum ada angka tercatat"}
                    </td>
                    <td style={{ textAlign: "right" }}><b>{r.total}</b></td>
                    <td>{r.penginput.join(", ") || "—"}</td>
                    <td><span className={`peran ${STATUS_REKAP[r.status ?? "draft"].cls}`}>{STATUS_REKAP[r.status ?? "draft"].n}</span></td>
                  </tr>
                ))}
                {riwayat.length === 0 && <tr><td colSpan={5} className="empty">Belum ada rekap di periode ini.</td></tr>}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {dialogKat && <DialogKategori kategori={data.kategori} tutup={() => setDialogKat(false)} />}
    </section>
  );
}

/** Batang horizontal: label panjang tetap terbaca. */
function BatangH({ rows }: { rows: { n: string; v: number }[] }) {
  const max = Math.max(1, ...rows.map((r) => r.v));
  return (
    <div className="hbar">
      {rows.map((r) => (
        <div key={r.n} className="hrow">
          <span title={r.n}>{r.n}</span>
          <div className="tr"><i style={{ width: `${(r.v / max) * 100}%`, background: "var(--g5)" }} /></div>
          <b>{r.v}</b>
        </div>
      ))}
    </div>
  );
}

/** Grafik garis sederhana (SVG). */
function Garis({ rows }: { rows: { x: string; v: number }[] }) {
  const W = 560, H = 220, L = 34, B = 26, T = 12;
  const max = Math.max(4, Math.ceil(Math.max(0, ...rows.map((r) => r.v)) / 4) * 4);
  const x = (i: number) => L + (rows.length <= 1 ? (W - L) / 2 : (i * (W - L - 10)) / (rows.length - 1));
  const y = (v: number) => T + (H - T - B) * (1 - v / max);
  const pts = rows.map((r, i) => `${x(i)},${y(r.v)}`).join(" ");
  const tiap = Math.ceil(rows.length / 8);
  return (
    <svg className="garis" viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Perkembangan total aktivitas">
      {[0, 1, 2, 3, 4].map((k) => (
        <g key={k}>
          <line x1={L} x2={W} y1={y((max * k) / 4)} y2={y((max * k) / 4)} stroke="#e4e7e2" strokeDasharray="4 4" />
          <text x={L - 8} y={y((max * k) / 4) + 4} textAnchor="end" fontSize="11" fill="#6b736d">{(max * k) / 4}</text>
        </g>
      ))}
      {rows.length > 1 && <polygon points={`${x(0)},${y(0)} ${pts} ${x(rows.length - 1)},${y(0)}`} fill="rgba(31,157,85,.12)" />}
      <polyline points={pts} fill="none" stroke="#1f9d55" strokeWidth="3" strokeLinejoin="round" />
      {rows.map((r, i) => (
        <g key={i}>
          <circle cx={x(i)} cy={y(r.v)} r="4" fill="#0e4a2b"><title>{`${r.x}: ${r.v}`}</title></circle>
          {i % tiap === 0 && <text x={x(i)} y={H - 6} textAnchor="middle" fontSize="11" fill="#6b736d">{r.x}</text>}
        </g>
      ))}
    </svg>
  );
}

function DialogKategori({ kategori, tutup }: { kategori: KategoriRekap[]; tutup: () => void }) {
  const { toast } = useKegiatan();
  const [pending, start] = useTransition();
  const [error, setError] = useState("");
  const [ubah, setUbah] = useState<(InputKategoriRekap & { id: string | null }) | null>(null);
  const kelompok = [...new Set(kategori.map((k) => k.kelompok))];
  const urut = [...kategori].sort((a, b) => a.urutan - b.urutan);

  useEffect(() => {
    const esc = (e: KeyboardEvent) => e.key === "Escape" && !pending && tutup();
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [pending, tutup]);

  const jalankan = (fn: () => Promise<{ ok: boolean; error?: string }>, pesan: string) =>
    start(async () => {
      setError("");
      const r = await fn();
      if (!r.ok) return setError(r.error ?? "Gagal.");
      toast(pesan);
      setUbah(null);
    });

  const baru = () => setUbah({ id: null, nama: "", kelompok: kelompok[0] ?? "Lainnya", urutan: Math.max(0, ...kategori.map((k) => k.urutan)) + 1, pakai_topik: false, aktif: true });

  return (
    <div className="modal show" role="dialog" aria-modal="true" aria-label="Kategori rekap" onMouseDown={(e) => e.target === e.currentTarget && !pending && tutup()}>
      <div className="card lebar" style={{ position: "relative" }}>
        <button className="nb x" onClick={tutup} aria-label="Tutup" disabled={pending}><Icon name="x" size={18} /></button>
        <h3 style={{ margin: "0 0 4px" }}>Kategori rekap</h3>
        <p className="sub" style={{ marginBottom: 16 }}>Kategori yang sudah punya angka tidak bisa dihapus; nonaktifkan supaya tidak muncul lagi di input.</p>
        {error && <div className="err" role="alert" style={{ marginBottom: 14 }}>{error}</div>}
        {ubah ? (
          <form className={`fm ${pending ? "pending" : ""}`} onSubmit={(e) => { e.preventDefault(); const { id, ...v } = ubah; jalankan(() => simpanKategoriRekap(id, v), "Kategori disimpan"); }}>
            <label>Nama kategori<input required maxLength={60} value={ubah.nama} onChange={(e) => setUbah({ ...ubah, nama: e.target.value })} autoFocus /></label>
            <div className="row">
              <label>Kelompok
                <input required maxLength={40} list="kelompok-rekap" value={ubah.kelompok} onChange={(e) => setUbah({ ...ubah, kelompok: e.target.value })} />
                <datalist id="kelompok-rekap">{kelompok.map((k) => <option key={k} value={k} />)}</datalist>
              </label>
              <label>Urutan<input type="number" min={0} max={999} value={ubah.urutan} onChange={(e) => setUbah({ ...ubah, urutan: Number(e.target.value) || 0 })} /></label>
            </div>
            <label className="chkrow"><input type="checkbox" checked={ubah.pakai_topik} onChange={(e) => setUbah({ ...ubah, pakai_topik: e.target.checked })} />Tanyakan topik setelah +1 (untuk kategori pertanyaan)</label>
            <label className="chkrow"><input type="checkbox" checked={ubah.aktif} onChange={(e) => setUbah({ ...ubah, aktif: e.target.checked })} />Aktif (muncul di input rekap)</label>
            <div className="actions">
              <button type="button" className="btn ghost" onClick={() => setUbah(null)} disabled={pending}>Kembali</button>
              <button className="btn" disabled={pending}>{pending ? "Menyimpan…" : "Simpan"}</button>
            </div>
          </form>
        ) : (
          <div className="fm">
            <ul className="katlist">
              {urut.map((k) => (
                <li key={k.id} style={{ opacity: k.aktif ? 1 : 0.55 }}>
                  <span style={{ flex: 1 }}><b>{k.nama}</b> <small className="sub">· {k.kelompok}{k.pakai_topik ? " · dengan topik" : ""}{k.aktif ? "" : " · nonaktif"}</small></span>
                  <button type="button" className="ib" onClick={() => setUbah({ id: k.id, nama: k.nama, kelompok: k.kelompok, urutan: k.urutan, pakai_topik: k.pakai_topik, aktif: k.aktif })} aria-label={`Ubah ${k.nama}`}><Icon name="edit" size={16} /></button>
                  <button type="button" className="ib del" disabled={pending} onClick={() => confirm(`Hapus kategori "${k.nama}"?`) && jalankan(() => hapusKategoriRekap(k.id), "Kategori dihapus")} aria-label={`Hapus ${k.nama}`}><Icon name="trash" size={16} /></button>
                </li>
              ))}
            </ul>
            <div className="actions"><button type="button" className="btn" onClick={baru}><Icon name="plus" size={16} />Kategori baru</button></div>
          </div>
        )}
      </div>
    </div>
  );
}
