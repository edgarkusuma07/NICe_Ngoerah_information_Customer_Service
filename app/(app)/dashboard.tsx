"use client";

import Link from "next/link";
import { Badge, Bars, Pie, Stat } from "@/components/charts";
import { Icon } from "@/components/icon";
import { Item, Kosong } from "@/components/item";
import { useKegiatan } from "@/components/kegiatan-provider";
import { SceneRumahSakit } from "@/components/scene";
import { addD, durasi, fmtJam, fmtPendek, HARI, KATEGORI, pd, senin, statusOf, urut, ymd, type KategoriKey, type Kegiatan } from "@/lib/kegiatan";

export function Dashboard({ list }: { list: Kegiatan[] }) {
  const { stamp, today, bukaForm } = useKegiatan();
  const T = pd(today);
  const ym = today.slice(0, 7);
  const prev = new Date(T.getFullYear(), T.getMonth() - 1, 1);
  const pym = ymd(prev).slice(0, 7);
  const cur = list.filter((a) => a.tanggal.startsWith(ym));
  const pv = list.filter((a) => a.tanggal.startsWith(pym));
  const jam = (L: Kegiatan[]) => L.reduce((s, a) => s + durasi(a), 0);
  const selesai = (L: Kegiatan[]) => L.filter((a) => a.selesai).length;
  const telat = cur.filter((a) => statusOf(a, stamp) === "terlambat").length;

  const h = Number(stamp.slice(11, 13));
  const salam = h < 11 ? "Selamat pagi" : h < 15 ? "Selamat siang" : h < 18 ? "Selamat sore" : "Selamat malam";
  const tod = list.filter((a) => a.tanggal === today);
  const up = list.filter((a) => !a.selesai && `${a.tanggal} ${a.sampaiSelesai ? "23:59" : a.akhir}` >= stamp).sort(urut);
  const nx = up[0];

  const cc = new Map<KategoriKey, number>();
  cur.forEach((a) => cc.set(a.kategori, (cc.get(a.kategori) ?? 0) + 1));
  const pcc = new Map<KategoriKey, number>();
  pv.forEach((a) => pcc.set(a.kategori, (pcc.get(a.kategori) ?? 0) + 1));
  const ent = [...cc.entries()].sort((a, b) => b[1] - a[1]);

  const mon = senin(T);
  const week = [...Array(7)].map((_, i) => {
    const d = addD(mon, i),
      L = list.filter((a) => a.tanggal === ymd(d));
    return { x: HARI[d.getDay()].slice(0, 3), a: L.length, b: selesai(L) };
  });

  return (
    <section className="view" id="v-dashboard">
      <div className="grid">
        <div className="card hero">
          <SceneRumahSakit />
          <div className="txt">
            <span className="pill flat">Hari ini</span>
            <h2>{salam}, Siap Melayani?</h2>
            <p>{tod.length ? `Hari ini ada ${tod.length} kegiatan, ${selesai(tod)} sudah selesai.` : "Belum ada kegiatan hari ini. Isi jadwal untuk mulai mencatat."}</p>
            <div style={{ height: 18 }} />
            <div className="nx">
              <div className="ic">
                <Icon name="pin" />
              </div>
              {nx ? (
                <>
                  <div style={{ flex: 1 }}>
                    <small>
                      Berikutnya · {nx.tanggal === today ? "Hari ini" : fmtPendek(pd(nx.tanggal))}, {nx.mulai}
                    </small>
                    <b>{nx.judul}</b>
                    <small>{nx.tempat}</small>
                  </div>
                  <button className="btn" style={{ height: 40, padding: "0 16px" }} onClick={() => bukaForm(nx)}>
                    Detail
                  </button>
                </>
              ) : (
                <div>
                  <b>Tidak ada kegiatan mendatang</b>
                  <small>Tambahkan rencana baru</small>
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="card catcard">
          <div className="hd">
            <div>
              <h3>Kategori kegiatan</h3>
              <p className="sub">Sebaran jenis kegiatan bulan ini</p>
            </div>
          </div>
          <Pie parts={ent.map(([k, v]) => ({ c: KATEGORI[k].c, v }))} total={cur.length} />
          <div className="legend">
            {ent.length ? (
              ent.map(([k, v]) => (
                <div key={k}>
                  <i style={{ background: KATEGORI[k].c }} />
                  <span>{KATEGORI[k].n}</span>
                  <b>{v}</b>
                  <Badge cur={v} prev={pcc.get(k) ?? 0} netral />
                </div>
              ))
            ) : (
              <Kosong>Belum ada data bulan ini</Kosong>
            )}
          </div>
        </div>

        <Stat dark icon={<Icon name="list" />} label="Total kegiatan" val={cur.length} badge={<Badge cur={cur.length} prev={pv.length} />} cmp="dibanding bulan lalu" />
        <Stat icon={<Icon name="clock" />} label="Jam kegiatan" val={fmtJam(jam(cur))} badge={<Badge cur={jam(cur)} prev={jam(pv)} />} cmp="jam bulan ini" />
        <Stat
          icon={<Icon name="flame" />}
          label="Terlambat"
          val={telat}
          badge={telat ? <span className="pill neg">Perlu tindak lanjut</span> : <span className="pill">Aman</span>}
          cmp="belum selesai, waktu sudah lewat"
        />
        <Stat icon={<Icon name="award" />} label="Selesai" val={selesai(cur)} badge={<Badge cur={selesai(cur)} prev={selesai(pv)} />} cmp="kegiatan bulan ini" />

        <div className="card s8">
          <div className="hd">
            <div>
              <h3>Aktivitas minggu ini</h3>
              <p className="sub">Kegiatan terjadwal dan yang sudah selesai per hari</p>
            </div>
            <div className="sp" />
            <div className="keys">
              <span><i style={{ background: "var(--g5)" }} />Terjadwal</span>
              <span><i style={{ background: "var(--g9)" }} />Selesai</span>
            </div>
          </div>
          <Bars rows={week} />
        </div>
        <div className="card s4">
          <div className="hd">
            <div>
              <h3>Akan datang</h3>
              <p className="sub">Lima kegiatan berikutnya</p>
            </div>
            <div className="sp" />
            <Link className="pill flat" href="/kalender" style={{ textDecoration: "none" }}>
              Lihat kalender
            </Link>
          </div>
          <div className="list">{up.length ? up.slice(0, 5).map((a) => <Item key={a.id} k={a} tanggal />) : <Kosong>Semua beres. Tidak ada rencana mendatang.</Kosong>}</div>
        </div>
      </div>
    </section>
  );
}
