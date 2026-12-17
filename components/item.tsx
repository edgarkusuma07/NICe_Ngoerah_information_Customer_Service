"use client";

import { Icon } from "@/components/icon";
import { useKegiatan } from "@/components/kegiatan-provider";
import { fmtPendek, KATEGORI, pd, STATUS, statusOf, waktu, type Kegiatan } from "@/lib/kegiatan";

export function StatusPill({ k }: { k: Kegiatan }) {
  const { stamp } = useKegiatan();
  const s = statusOf(k, stamp);
  return <span className={`st ${s}`}>{STATUS[s].n}</span>;
}

export function Item({ k, tanggal }: { k: Kegiatan; tanggal?: boolean }) {
  const { stamp, toggle, bukaForm, hapus } = useKegiatan();
  const c = KATEGORI[k.kategori];
  const late = statusOf(k, stamp) === "terlambat";
  return (
    <div className={`item ${k.selesai ? "done" : ""} ${late ? "late" : ""}`}>
      <button className="cb" onClick={() => toggle(k)} aria-label={k.selesai ? "Tandai belum selesai" : "Tandai selesai"}>
        <Icon name="check" />
      </button>
      <div className="t">
        <b>{k.judul}</b>
        <small>
          {tanggal && `${fmtPendek(pd(k.tanggal))} · `}
          {waktu(k)} · {k.tempat}
          {k.keterangan && ` · ${k.keterangan}`}{" "}
          <span className="cat" style={{ background: c.c }}>
            {c.n}
          </span>{" "}
          <StatusPill k={k} />
        </small>
      </div>
      <div className="acts">
        <button onClick={() => bukaForm(k)} aria-label="Edit">
          <Icon name="edit" />
        </button>
        <button onClick={() => hapus(k)} aria-label="Hapus">
          <Icon name="trash" />
        </button>
      </div>
    </div>
  );
}

export function Kosong({ children }: { children: React.ReactNode }) {
  return <div className="empty">{children}</div>;
}
