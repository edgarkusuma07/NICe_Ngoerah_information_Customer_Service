"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Ring, Stat, StackBars } from "@/components/charts";
import { Icon } from "@/components/icon";
import { Item, Kosong, StatusPill } from "@/components/item";
import { useKegiatan } from "@/components/kegiatan-provider";
import { addD, BULAN, durasi, fmtD, fmtJam, HARI, KATEGORI, KATEGORI_KEYS, pd, rekap, waktu, ymd, type FilterMonitoring, type Kegiatan } from "@/lib/kegiatan";

export type RingkasLayanan = {
  total: number; hariTerisi: number; terverifikasi: number; belum: number;
  kategori: { n: string; v: number }[]; topik: { id: string; nama: string; v: number }[];
};

export function Monitoring({ list, filter, p, layanan }: { list: Kegiatan[]; filter: FilterMonitoring; p: { a: string; b: string; label: string }; layanan: RingkasLayanan | null }) {
  const { stamp, today, bukaForm } = useKegiatan();
  const router = useRouter();
  const path = usePathname();
  const [q, setQ] = useState(filter.q);

  const params = (f: FilterMonitoring) => {
    const s = new URLSearchParams();
    Object.entries(f).forEach(([k, v]) => v && !(k === "periode" && v === "bulan") && s.set(k, v));
    if (f.periode !== "kustom") {
      s.delete("dari");
      s.delete("sampai");
    }
    return s.toString();
  };
  const ubah = (x: Partial<FilterMonitoring>) => {
    const s = params({ ...filter, ...x });
    router.replace(s ? `${path}?${s}` : path, { scroll: false });
  };
  useEffect(() => {
    if (q === filter.q) return;
    const t = setTimeout(() => ubah({ q }), 350);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q]);

  const { L, jumlah, perKategori, tingkat } = rekap(list, filter, stamp);
  const tot = L.length;
  const pc = (v: number) => (tot ? `${Math.round((v / tot) * 100)}% dari total` : "—");
  const ekspor = (fmt: string) => {
    const s = params({ ...filter, q });
    return `/monitoring/ekspor/${fmt}${s ? "?" + s : ""}`;
  };

  // Grafik: per bulan bila periode > 1 bulan, selain itu per pekan.
  const A = pd(p.a),
    B = pd(p.b);
  const months = (B.getFullYear() - A.getFullYear()) * 12 + B.getMonth() - A.getMonth() + 1;
  const groups: { x: string; f: (x: Kegiatan) => boolean }[] = [];
  if (months > 1)
    for (let i = 0; i < months; i++) {
      const d = new Date(A.getFullYear(), A.getMonth() + i, 1),
        k = ymd(d).slice(0, 7);
      groups.push({ x: BULAN[d.getMonth()].slice(0, 3), f: (x) => x.tanggal.startsWith(k) });
    }
  else
    for (let d = new Date(A); d <= B; d = addD(d, 7)) {
      const s = ymd(d),
        e = ymd(addD(d, 6) > B ? B : addD(d, 6));
      groups.push({ x: `${pd(s).getDate()}–${pd(e).getDate()}`, f: (x) => x.tanggal >= s && x.tanggal <= e });
    }
  const rows = groups.map((g) => {
    const M = L.filter(g.f);
    return { x: g.x, r: M.filter((x) => x.status === "rencana").length, t: M.filter((x) => x.status === "terlambat").length, s: M.filter((x) => x.status === "selesai").length };
  });
  const jam = L.reduce((z, x) => z + durasi(x), 0);
  const sum = (k: "rencana" | "terlambat" | "selesai" | "total" | "jam") => perKategori.reduce((z, r) => z + r[k], 0);
  const T = pd(today);

  return (
    <section className="view" id="v-monitoring">
      <div className="print-head">
        <b>RSUP Prof. Ngoerah</b>
        <span>Divisi Hukum &amp; Hubungan Masyarakat</span>
        <h2>Laporan Rekap Kegiatan</h2>
        <span>Periode: {p.label}</span>
      </div>
      <div className={`card mfilter ${filter.periode === "kustom" ? "kustom" : ""}`}>
        <label>
          Periode
          <select className="sel" value={filter.periode} onChange={(e) => ubah({ periode: e.target.value })}>
            <option value="bulan">Bulan ini</option>
            <option value="lalu">Bulan lalu</option>
            <option value="3">3 bulan terakhir</option>
            <option value="6">6 bulan terakhir</option>
            <option value="tahun">Tahun ini</option>
            <option value="kustom">Pilih tanggal</option>
          </select>
        </label>
        <label className="cus">
          Dari
          <input type="date" className="sel" value={filter.dari || p.a} onChange={(e) => ubah({ dari: e.target.value })} />
        </label>
        <label className="cus">
          Sampai
          <input type="date" className="sel" value={filter.sampai || p.b} onChange={(e) => ubah({ sampai: e.target.value })} />
        </label>
        <label>
          Kategori
          <select className="sel" value={filter.kategori} onChange={(e) => ubah({ kategori: e.target.value })}>
            <option value="">Semua</option>
            {KATEGORI_KEYS.map((k) => (
              <option key={k} value={k}>{KATEGORI[k].n}</option>
            ))}
          </select>
        </label>
        <label>
          Status
          <select className="sel" value={filter.status} onChange={(e) => ubah({ status: e.target.value })}>
            <option value="">Semua</option>
            <option value="rencana">Direncanakan</option>
            <option value="terlambat">Terlambat</option>
            <option value="selesai">Selesai</option>
          </select>
        </label>
        <label className="grow">
          Cari
          <input type="search" className="sel" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Kegiatan, tempat, keterangan" />
        </label>
        <div className="mbtns">
          <a className="btn" href={ekspor("pdf")} style={{ textDecoration: "none" }}>
            <Icon name="pdf" />
            Unduh PDF
          </a>
          <a className="btn xl" href={ekspor("excel")} style={{ textDecoration: "none" }}>
            <Icon name="xls" />
            Unduh Excel
          </a>
          <button className="btn ghost" onClick={() => window.print()}>
            Cetak
          </button>
        </div>
      </div>

      <div className="grid">
        <Stat dark icon={<Icon name="list" />} label="Total kegiatan" val={tot} badge={<span className="pill flat" style={{ background: "#fff", color: "var(--g8)" }}>{p.label}</span>} cmp="sesuai filter" />
        <Stat icon={<Icon name="cal" />} label="Direncanakan" val={jumlah.rencana} badge={<span className="st rencana">Rencana</span>} cmp={pc(jumlah.rencana)} />
        <Stat icon={<Icon name="flame" />} label="Terlambat" val={jumlah.terlambat} badge={<span className="st terlambat">Terlambat</span>} cmp={pc(jumlah.terlambat)} />
        <Stat icon={<Icon name="award" />} label="Selesai" val={jumlah.selesai} badge={<span className="st selesai">Selesai</span>} cmp={pc(jumlah.selesai)} />

        <div className="card s8">
          <div className="hd">
            <div>
              <h3>Status kegiatan</h3>
              <p className="sub">{months > 1 ? "Jumlah kegiatan per bulan" : "Jumlah kegiatan per pekan"}</p>
            </div>
            <div className="sp" />
            <div className="keys">
              <span><i style={{ background: "#2563eb" }} />Direncanakan</span>
              <span><i style={{ background: "#dc2626" }} />Terlambat</span>
              <span><i style={{ background: "#1f9d55" }} />Selesai</span>
            </div>
          </div>
          <StackBars rows={rows} />
        </div>
        <div className="card s4">
          <div className="hd">
            <div>
              <h3>Tingkat penyelesaian</h3>
              <p className="sub">Selesai dibanding kegiatan yang jatuh tempo</p>
            </div>
          </div>
          <Ring pct={tingkat} label="tepat diselesaikan" />
          <div className="kv">
            <div><small>Total jam</small><b>{fmtJam(jam)} j</b></div>
            <div><small>Rata-rata durasi</small><b>{tot ? fmtJam(jam / tot) : 0} j</b></div>
            <div><small>Lokasi berbeda</small><b>{new Set(L.map((x) => x.tempat)).size}</b></div>
            <div><small>Kategori aktif</small><b>{perKategori.length}</b></div>
          </div>
        </div>
        <div className="card s6">
          <div className="hd">
            <div>
              <h3>Rekap per kategori</h3>
              <p className="sub">Jumlah kegiatan menurut status</p>
            </div>
          </div>
          <div className="scroll">
            <table className="rtab">
              <thead>
                <tr><th>Kategori</th><th className="n">Rencana</th><th className="n">Terlambat</th><th className="n">Selesai</th><th className="n">Total</th><th className="n">Jam</th></tr>
              </thead>
              <tbody>
                {perKategori.length ? (
                  perKategori.map((r) => (
                    <tr key={r.k}>
                      <td><span className="ct" style={{ background: KATEGORI[r.k].c }} />{r.n}</td>
                      <td className="n">{r.rencana}</td>
                      <td className="n">{r.terlambat}</td>
                      <td className="n">{r.selesai}</td>
                      <td className="n"><b>{r.total}</b></td>
                      <td className="n">{fmtJam(r.jam)}</td>
                    </tr>
                  ))
                ) : (
                  <tr><td colSpan={6} className="empty">Tidak ada data</td></tr>
                )}
              </tbody>
              <tfoot>
                <tr><td>Jumlah</td><td className="n">{sum("rencana")}</td><td className="n">{sum("terlambat")}</td><td className="n">{sum("selesai")}</td><td className="n">{sum("total")}</td><td className="n">{fmtJam(sum("jam"))}</td></tr>
              </tfoot>
            </table>
          </div>
        </div>
        <div className="card s6 noprint">
          <div className="hd">
            <div>
              <h3>Perlu tindak lanjut</h3>
              <p className="sub">Kegiatan terlambat, terlama di atas</p>
            </div>
          </div>
          <div className="list">
            {L.some((x) => x.status === "terlambat") ? L.filter((x) => x.status === "terlambat").slice(0, 6).map((x) => <Item key={x.id} k={x} tanggal />) : <Kosong>Tidak ada kegiatan terlambat.</Kosong>}
          </div>
        </div>
        {layanan && (
          <div className="card s12">
            <div className="hd">
              <div>
                <h3>Rekap layanan informasi &amp; Humas</h3>
                <p className="sub">
                  {layanan.total} aktivitas · {layanan.hariTerisi} hari terisi · {layanan.terverifikasi} hari terverifikasi
                  {layanan.belum > 0 && <> · <b style={{ color: "#b45309" }}>{layanan.belum} hari belum diverifikasi</b></>}
                </p>
              </div>
              <div className="sp" />
              <a className="btn ghost mini noprint" href={`/rekap/ekspor/xlsx?dari=${p.a}&sampai=${p.b}`} download><Icon name="xls" size={16} />Excel</a>
              <a className="btn ghost mini noprint" href={`/rekap/ekspor/pdf?dari=${p.a}&sampai=${p.b}`} download><Icon name="pdf" size={16} />PDF</a>
              <a className="btn ghost mini noprint" href="/rekap">Buka rekap</a>
            </div>
            <div className="ml-grid">
              <div className="hbar">
                {layanan.kategori.map((k) => {
                  const max = Math.max(1, ...layanan.kategori.map((x) => x.v));
                  return (
                    <div key={k.n} className="hrow">
                      <span title={k.n}>{k.n}</span>
                      <div className="tr"><i style={{ width: `${(k.v / max) * 100}%`, background: "var(--g5)" }} /></div>
                      <b>{k.v}</b>
                    </div>
                  );
                })}
              </div>
              <div>
                <b style={{ fontSize: 14 }}>Topik paling sering ditanyakan</b>
                {layanan.topik.length ? (
                  <ol className="rk-topik" style={{ marginTop: 10 }}>
                    {layanan.topik.map((t) => <li key={t.id}><span>{t.nama}</span><i style={{ width: `${(t.v / layanan.topik[0].v) * 100}%` }} /><b>{t.v}</b></li>)}
                  </ol>
                ) : <p className="sub">Belum ada topik tercatat di periode ini.</p>}
              </div>
            </div>
          </div>
        )}
        <div className="card s12">
          <div className="hd">
            <div>
              <h3>Daftar kegiatan</h3>
              <p className="sub">{tot} kegiatan · {p.label}</p>
            </div>
          </div>
          <div className="scroll">
            <table className="rtab detail">
              <thead>
                <tr><th className="n">No</th><th>Tanggal</th><th>Hari</th><th>Waktu</th><th>Kegiatan</th><th>Kategori</th><th>Tempat</th><th>Ket</th><th>Dicatat oleh</th><th>Status</th></tr>
              </thead>
              <tbody>
                {L.length ? (
                  L.map((x, i) => (
                    <tr key={x.id} className={x.status === "terlambat" ? "late" : ""} onClick={() => bukaForm(x)}>
                      <td className="n">{i + 1}</td>
                      <td>{fmtD(x.tanggal)}</td>
                      <td>{HARI[pd(x.tanggal).getDay()]}</td>
                      <td>{waktu(x)}</td>
                      <td><b>{x.judul}</b></td>
                      <td><span className="ct" style={{ background: KATEGORI[x.kategori].c }} />{KATEGORI[x.kategori].n}</td>
                      <td>{x.tempat}</td>
                      <td>{x.keterangan}</td>
                      <td>{x.dibuatOleh ?? "—"}</td>
                      <td><StatusPill k={x} /></td>
                    </tr>
                  ))
                ) : (
                  <tr><td colSpan={10} className="empty">Tidak ada kegiatan untuk filter ini</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
      <div className="print-sign">
        <div>
          <span>Denpasar, {T.getDate()} {BULAN[T.getMonth()]} {T.getFullYear()}</span>
          <span>Mengetahui,</span>
          <span>Ka. Sub Bag Hukum</span>
          <br />
          <br />
          <br />
          <span>(..............................)</span>
          <span>NIP.</span>
        </div>
      </div>
    </section>
  );
}
