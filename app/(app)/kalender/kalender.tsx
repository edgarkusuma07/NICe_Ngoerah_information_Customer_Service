"use client";

import Link from "next/link";
import { useState } from "react";
import { Icon } from "@/components/icon";
import { Item, Kosong } from "@/components/item";
import { useKegiatan } from "@/components/kegiatan-provider";
import { addD, BULAN, durasi, fmtJam, fmtPanjang, KATEGORI, pd, senin, ymd, type Kegiatan } from "@/lib/kegiatan";

export function Kalender({ bulan, list, tglAwal }: { bulan: string; list: Kegiatan[]; tglAwal: string }) {
  const { today, bukaForm } = useKegiatan();
  const [sel, setSel] = useState(tglAwal);
  const b = pd(bulan),
    m = b.getMonth();
  const start = senin(b);
  const prev = ymd(new Date(b.getFullYear(), m - 1, 1)).slice(0, 7);
  const next = ymd(new Date(b.getFullYear(), m + 1, 1)).slice(0, 7);
  const byDate = (ds: string) => list.filter((a) => a.tanggal === ds);
  const hari = [...Array(42)].map((_, i) => addD(start, i)).filter((d, i) => !(i >= 35 && addD(start, 35).getMonth() !== m));
  const L = byDate(sel);

  return (
    <section className="view">
      <div className="grid">
        <div className="card s8">
          <div className="calhd">
            <Link className="nb" href={`/kalender?bulan=${prev}`} aria-label="Bulan sebelumnya">
              <Icon name="left" />
            </Link>
            <h3>
              {BULAN[m]} {b.getFullYear()}
            </h3>
            <Link className="nb" href={`/kalender?bulan=${next}`} aria-label="Bulan berikutnya">
              <Icon name="right" />
            </Link>
            <div style={{ flex: 1 }} />
            <Link className="btn ghost" href="/kalender" style={{ textDecoration: "none" }}>
              Hari ini
            </Link>
            <a className="btn xl" href={`/ekspor/bulanan?bulan=${bulan.slice(0, 7)}`} download title="Unduh jadwal bulan ini (Excel)">
              <Icon name="xls" />
              Cetak bulanan
            </a>
          </div>
          <div className="cal">
            {["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"].map((d) => (
              <div className="dn" key={d}>{d}</div>
            ))}
            {hari.map((d) => {
              const ds = ymd(d),
                A = byDate(ds);
              return (
                <button
                  key={ds}
                  className={`day ${d.getMonth() !== m ? "out" : ""} ${ds === today ? "today" : ""} ${ds === sel ? "sel" : ""}`}
                  onClick={() => setSel(ds)}
                  aria-label={`${fmtPanjang(d)}, ${A.length} kegiatan`}
                >
                  <span className="n">{d.getDate()}</span>
                  {A.slice(0, 2).map((a) => (
                    <span key={a.id} className="ch" style={{ background: KATEGORI[a.kategori].c }}>{a.judul}</span>
                  ))}
                  {A.length > 2 && <span className="more">+{A.length - 2} lainnya</span>}
                  <span className="dots">
                    {A.slice(0, 4).map((a) => (
                      <i key={a.id} style={{ background: KATEGORI[a.kategori].c }} />
                    ))}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
        <div className="card s4">
          <div className="hd">
            <div>
              <h3>{fmtPanjang(pd(sel))}</h3>
              <p className="sub">{L.length ? `${L.length} kegiatan · ${fmtJam(L.reduce((s, a) => s + durasi(a), 0))} jam` : "Belum ada kegiatan"}</p>
            </div>
          </div>
          <div className="list">{L.length ? L.map((a) => <Item key={a.id} k={a} />) : <Kosong>Belum ada agenda di tanggal ini.</Kosong>}</div>
          <div style={{ display: "flex", gap: 10, marginTop: 16, flexWrap: "wrap" }}>
            <button className="btn" style={{ flex: 1 }} onClick={() => bukaForm(null, { tanggal: sel })}>
              <Icon name="plus" />
              Tambah
            </button>
            <Link className="btn ghost" style={{ flex: 1, textDecoration: "none" }} href={`/jadwal?tgl=${sel}`}>
              Buka jadwal
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
