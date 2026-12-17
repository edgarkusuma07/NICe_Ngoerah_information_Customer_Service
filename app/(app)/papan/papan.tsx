"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Fragment, useEffect, useRef, useState, useTransition } from "react";
import { simpanJudulPapan } from "@/app/actions/kegiatan";
import { Icon } from "@/components/icon";
import { StatusPill } from "@/components/item";
import { useKegiatan } from "@/components/kegiatan-provider";
import { addD, BULAN, fmtPendek, HARI, KATEGORI, KATEGORI_KEYS, pd, statusOf, ymd, type Kegiatan } from "@/lib/kegiatan";

export function Papan({ senin, list, judul }: { senin: string; list: Kegiatan[]; judul: string }) {
  const { today, stamp, bukaForm, toast } = useKegiatan();
  const router = useRouter();
  const [fc, setFc] = useState("");
  const boardRef = useRef<HTMLDivElement>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const [, start] = useTransition();

  // Papan diperbarui otomatis setiap 30 detik (data dari pengguna lain ikut tampil).
  useEffect(() => {
    const t = setInterval(() => {
      if (document.activeElement !== titleRef.current && !document.querySelector(".modal.show")) router.refresh();
    }, 30000);
    return () => clearInterval(t);
  }, [router]);

  const mon = pd(senin),
    sun = addD(mon, 6);
  const range =
    mon.getMonth() === sun.getMonth()
      ? `${mon.getDate()} – ${sun.getDate()} ${BULAN[sun.getMonth()]} ${sun.getFullYear()}`
      : `${fmtPendek(mon)}${mon.getFullYear() !== sun.getFullYear() ? " " + mon.getFullYear() : ""} – ${fmtPendek(sun)} ${sun.getFullYear()}`;
  const nt = stamp.slice(11);

  function simpanJudul() {
    const el = titleRef.current;
    if (!el) return;
    const v = el.textContent?.trim() || judul;
    el.textContent = v;
    if (v === judul) return;
    start(async () => {
      const r = await simpanJudulPapan(v);
      toast(r.ok ? "Judul papan disimpan" : r.error);
    });
  }

  function layarPenuh() {
    try {
      if (document.fullscreenElement) document.exitFullscreen();
      else boardRef.current?.requestFullscreen().catch(() => toast("Layar penuh tidak didukung di sini"));
    } catch {
      toast("Layar penuh tidak didukung di sini");
    }
  }

  return (
    <section className="view" id="v-papan">
      <div className="btool">
        <Link className="nb" href={`/papan?minggu=${ymd(addD(mon, -7))}`} aria-label="Minggu sebelumnya">
          <Icon name="left" />
        </Link>
        <Link className="nb" href={`/papan?minggu=${ymd(addD(mon, 7))}`} aria-label="Minggu berikutnya">
          <Icon name="right" />
        </Link>
        <Link className="btn ghost" href="/papan" style={{ textDecoration: "none" }}>
          Minggu ini
        </Link>
        <select className="sel" value={fc} onChange={(e) => setFc(e.target.value)} aria-label="Filter kategori">
          <option value="">Semua kategori</option>
          {KATEGORI_KEYS.map((k) => (
            <option key={k} value={k}>{KATEGORI[k].n}</option>
          ))}
        </select>
        <div style={{ flex: 1 }} />
        <a className="btn xl" href={`/ekspor/mingguan?minggu=${senin}${fc ? `&kategori=${fc}` : ""}`} download title="Unduh jadwal minggu ini (Excel)">
          <Icon name="xls" />
          Cetak mingguan
        </a>
        <button className="btn" onClick={layarPenuh}>
          <Icon name="full" />
          Layar penuh
        </button>
      </div>
      <div className="board" ref={boardRef}>
        <div className="bhead">
          <h2
            ref={titleRef}
            contentEditable
            suppressContentEditableWarning
            spellCheck={false}
            title="Klik untuk mengubah judul papan"
            onBlur={simpanJudul}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                e.currentTarget.blur();
              }
            }}
          >
            {judul}
          </h2>
          <div className="bmeta">
            <span>{range}</span>
            <span id="bClock">{nt.replace(":", ".")}</span>
          </div>
        </div>
        <div className="scroll">
          <table className="btab">
            <thead>
              <tr>
                <th style={{ width: 64 }}>No</th>
                <th style={{ width: 120 }}>Hari</th>
                <th style={{ width: 200 }}>Tanggal</th>
                <th>Kegiatan</th>
                <th style={{ width: 190 }}>Tempat</th>
                <th style={{ width: 190 }}>Ket</th>
              </tr>
            </thead>
            <tbody>
              {[...Array(7)].map((_, i) => {
                const d = addD(mon, i),
                  ds = ymd(d),
                  L = list.filter((a) => a.tanggal === ds && (!fc || a.kategori === fc)),
                  n = Math.max(1, L.length),
                  td = ds === today ? "today" : "";
                const head = (
                  <>
                    <td className="no" rowSpan={n}>{i + 1}.</td>
                    <td className="hari" rowSpan={n}>{HARI[d.getDay()]}</td>
                  </>
                );
                if (!L.length)
                  return (
                    <tr key={ds} className={td}>
                      {head}
                      <td colSpan={4}>
                        <button className="add" onClick={() => bukaForm(null, { tanggal: ds })}>
                          + Tambah kegiatan {d.getDate()}/{d.getMonth() + 1}
                        </button>
                      </td>
                    </tr>
                  );
                return (
                  <Fragment key={ds}>
                    {L.map((a, k) => {
                      const live = !a.selesai && ds === today && a.mulai <= nt && (a.sampaiSelesai || a.akhir > nt);
                      const late = statusOf(a, stamp) === "terlambat";
                      return (
                        <tr key={a.id} className={`${td} ${a.selesai ? "done" : ""} ${late ? "late" : ""}`} onClick={() => bukaForm(a)} style={{ cursor: "pointer" }}>
                          {k === 0 && head}
                          <td className="tg">
                            <b>
                              {d.getDate()}/{d.getMonth() + 1}/{d.getFullYear()}
                            </b>
                            <small>{a.sampaiSelesai ? `${a.mulai} – s/d selesai` : `${a.mulai} – ${a.akhir}`}</small>
                          </td>
                          <td className="kg">
                            <span className="ct" style={{ background: KATEGORI[a.kategori].c }} />
                            <b>{a.judul}</b> {live ? <span className="pill live">Berlangsung</span> : <StatusPill k={a} />}
                            {a.catatan && (
                              <>
                                <br />
                                <small style={{ color: "var(--mute)" }}>{a.catatan}</small>
                              </>
                            )}
                          </td>
                          <td>{a.tempat}</td>
                          <td>{a.keterangan}</td>
                        </tr>
                      );
                    })}
                  </Fragment>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
      <p className="note">
        Papan terisi otomatis dari data kegiatan dan diperbarui setiap 30 detik. Klik baris untuk mengedit, klik baris kosong untuk menambah, klik judul untuk mengganti nama papan.
      </p>
    </section>
  );
}
