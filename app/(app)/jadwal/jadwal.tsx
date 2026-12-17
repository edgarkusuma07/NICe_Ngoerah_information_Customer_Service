"use client";

import Link from "next/link";
import { useState } from "react";
import { Icon } from "@/components/icon";
import { awal, KegiatanForm, type Preset } from "@/components/kegiatan-form";
import { useKegiatan } from "@/components/kegiatan-provider";
import { addD, durasi, fmtJam, fmtPanjang, HARI, KATEGORI, mins, pad, pd, senin, STATUS, statusOf, waktu, ymd, type Kegiatan } from "@/lib/kegiatan";

const H0 = 5,
  H1 = 24,
  PX = 60;

export function Jadwal({ tgl, list }: { tgl: string; list: Kegiatan[] }) {
  const { today, stamp, toast } = useKegiatan();
  const [edit, setEdit] = useState<{ k: Kegiatan | null; preset?: Preset; n: number }>({ k: null, n: 0 });
  const mon = senin(pd(tgl));
  const L = list.filter((a) => a.tanggal === tgl);
  const isi = (k: Kegiatan | null, preset?: Preset) => setEdit((e) => ({ k, preset, n: e.n + 1 }));

  // Kegiatan yang bertumpuk diletakkan berdampingan.
  const lanes: number[] = [];
  const pos = L.map((a) => {
    const s = Math.max(mins(a.mulai), H0 * 60),
      e = Math.max(mins(a.akhir), s + 30);
    let li = lanes.findIndex((x) => x <= s);
    if (li < 0) {
      li = lanes.length;
      lanes.push(e);
    } else lanes[li] = e;
    return { a, s, e, li };
  });
  const nl = Math.max(1, lanes.length);
  const nowMin = Number(stamp.slice(11, 13)) * 60 + Number(stamp.slice(14, 16));

  return (
    <section className="view">
      <div className="grid">
        <div className="card s8">
          <div className="week">
            <Link className="nb" href={`/jadwal?tgl=${ymd(addD(pd(tgl), -7))}`} aria-label="Minggu sebelumnya">
              <Icon name="left" />
            </Link>
            <div className="ds">
              {[...Array(7)].map((_, i) => {
                const d = addD(mon, i),
                  ds = ymd(d),
                  n = list.filter((a) => a.tanggal === ds).length;
                return (
                  <Link key={ds} className={`wd ${ds === tgl ? "on" : ""}`} href={`/jadwal?tgl=${ds}`} style={{ textDecoration: "none" }}>
                    {n > 0 && <i className="c" />}
                    <small>
                      {HARI[d.getDay()].slice(0, 3)}
                      {ds === today ? " •" : ""}
                    </small>
                    <b>{d.getDate()}</b>
                  </Link>
                );
              })}
            </div>
            <Link className="nb" href={`/jadwal?tgl=${ymd(addD(pd(tgl), 7))}`} aria-label="Minggu berikutnya">
              <Icon name="right" />
            </Link>
          </div>
          <div className="hd">
            <div>
              <h3>{fmtPanjang(pd(tgl))}</h3>
              <p className="sub">
                {L.length
                  ? `${L.length} kegiatan · ${L.filter((a) => a.selesai).length} selesai · ${fmtJam(L.reduce((s, a) => s + durasi(a), 0))} jam`
                  : "Belum ada kegiatan untuk hari ini"}
              </p>
            </div>
            <div className="sp" />
            <span className="pill flat">Klik jam kosong untuk mengisi</span>
            <a className="btn xl" href={`/ekspor/harian?tgl=${tgl}`} download title="Unduh jadwal hari ini (Excel)">
              <Icon name="xls" />
              Cetak harian
            </a>
          </div>
          <div className="tl">
            {[...Array(H1 - H0)].map((_, i) => {
              const k = H0 + i;
              return (
                <div className="hr" key={k}>
                  <span>{pad(k)}:00</span>
                  <div onClick={() => isi(null, { tanggal: tgl, mulai: `${pad(k)}:00`, akhir: k >= 23 ? "23:59" : `${pad(k + 1)}:00` })} />
                </div>
              );
            })}
            {pos.map(({ a, s, e, li }) => {
              const st = statusOf(a, stamp);
              return (
                <button
                  key={a.id}
                  className={`blk ${a.selesai ? "done" : ""} ${st === "terlambat" ? "late" : ""}`}
                  onClick={() => isi(a)}
                  style={{
                    background: KATEGORI[a.kategori].c,
                    top: ((s - H0 * 60) / 60) * PX + 3,
                    height: ((e - s) / 60) * PX - 6,
                    left: `calc(66px + (100% - 76px) * ${li / nl})`,
                    width: `calc((100% - 76px) / ${nl} - 6px)`,
                  }}
                >
                  <b>{a.judul}</b>
                  <small>
                    {waktu(a)} · {a.tempat} · {STATUS[st].n}
                  </small>
                </button>
              );
            })}
            {tgl === today && nowMin >= H0 * 60 && <div className="now" style={{ top: ((nowMin - H0 * 60) / 60) * PX }} />}
          </div>
        </div>
        <div className="card s4">
          <div className="hd">
            <div>
              <h3>{edit.k ? "Edit kegiatan" : "Isi jadwal"}</h3>
              <p className="sub">Catat kegiatan untuk tanggal terpilih</p>
            </div>
          </div>
          <KegiatanForm
            key={`${tgl}-${edit.n}`}
            nilai={awal(edit.k, edit.preset ?? { tanggal: tgl }, tgl)}
            batalLabel="Kosongkan"
            fokus={edit.n > 0}
            onSaved={(p) => {
              toast(p);
              isi(null);
            }}
            onCancel={() => isi(null)}
          />
        </div>
      </div>
    </section>
  );
}
