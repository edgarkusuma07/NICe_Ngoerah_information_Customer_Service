"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useLayoutEffect, useRef, useState } from "react";
import { logout } from "@/app/(auth)/login/actions";
import { Icon, type IconName } from "@/components/icon";
import { useKegiatan } from "@/components/kegiatan-provider";
import { fmtPanjang, pd, type Kegiatan } from "@/lib/kegiatan";

type Menu = { href: string; label: string; icon: IconName; cnt?: number; late?: boolean };

export function AppShell({
  user,
  hitung,
  berikutnya,
  children,
}: {
  user: { nama: string; peran: "admin" | "staf" | "operator"; bidang: string | null };
  hitung: { bulan: number; hariIni: number; minggu: number; terlambat: number };
  berikutnya: Kegiatan | null;
  children: React.ReactNode;
}) {
  const path = usePathname();
  const router = useRouter();
  const { today, bukaForm } = useKegiatan();
  const navRef = useRef<HTMLElement>(null);
  const [indY, setIndY] = useState<number | null>(null);
  const [q, setQ] = useState("");

  const operator = user.peran === "operator";
  const info: Menu = { href: "/informasi", label: "Bank Informasi", icon: "info" };
  const rekap: Menu = { href: "/rekap", label: operator ? "Dashboard rekap" : "Rekap layanan", icon: "list" };
  const menu: Menu[] = operator ? [rekap, info] : [
    { href: "/", label: "Dashboard", icon: "home" },
    { href: "/kalender", label: "Kalender", icon: "cal", cnt: hitung.bulan },
    { href: "/jadwal", label: "Jadwal harian", icon: "clock", cnt: hitung.hariIni },
    { href: "/papan", label: "Papan kegiatan", icon: "board", cnt: hitung.minggu },
    info,
    rekap,
    { href: "/monitoring", label: "Monitoring", icon: "chart", cnt: hitung.terlambat || undefined, late: true },
    ...(user.peran === "admin" ? [{ href: "/pengguna", label: "Pengguna", icon: "users" as const }] : []),
  ];
  // Halaman layanan punya pencarian/aksi sendiri; kolom cari kegiatan & tombol Tambah disembunyikan.
  const diInfo = path.startsWith("/informasi") || path.startsWith("/rekap");
  const aktif = menu.find((m) => (m.href === "/" ? path === "/" : path.startsWith(m.href))) ?? menu[0];

  // Tab aktif yang menyatu ke konten bergeser halus ke menu yang dipilih.
  useLayoutEffect(() => {
    const ukur = () => {
      const a = navRef.current?.querySelector<HTMLElement>("a.on");
      if (a) setIndY(a.offsetTop);
    };
    ukur();
    const ro = new ResizeObserver(ukur);
    if (navRef.current) ro.observe(navRef.current);
    return () => ro.disconnect();
  }, [path]);

  const hari = berikutnya ? Math.round((pd(berikutnya.tanggal).getTime() - pd(today).getTime()) / 864e5) : 0;
  const inisial = user.nama.split(/\s+/).map((s) => s[0]).slice(0, 2).join("").toUpperCase();

  return (
    <div className="app">
      <aside className="side">
        <div className="panel">
          <div className="brand">
            <div className="logo">
              <Icon name="logo" />
            </div>
            <div>
              <b>NICe</b>
              <small>Ngoerah Information &amp; Customer Service</small>
            </div>
          </div>
          <div className="navlabel">Menu</div>
          <nav ref={navRef}>
            <div className="ind" style={{ transform: `translateY(${indY ?? 0}px)`, opacity: indY === null ? 0 : 1 }} />
            {menu.map((m) => (
              <Link key={m.href} href={m.href} className={m === aktif ? "on" : ""}>
                <Icon name={m.icon} />
                {m.label}
                {m.cnt ? <span className={`cnt ${m.late ? "late" : ""}`}>{m.cnt}</span> : null}
              </Link>
            ))}
          </nav>
          {!operator && <div className="trip">
            <svg className="bgm" viewBox="0 0 150 80" aria-hidden="true">
              <rect x="20" y="34" width="34" height="46" fill="#1f9d55" />
              <rect x="54" y="14" width="46" height="66" fill="#1f9d55" />
              <rect x="100" y="30" width="38" height="50" fill="#1f9d55" />
              <path d="M73 22h8v6h6v8h-6v6h-8v-6h-6v-8h6z" fill="#fff" />
            </svg>
            <span className="tag">
              <Icon name="pin" size={14} />
              Agenda berikutnya
            </span>
            <h4>{berikutnya ? berikutnya.judul : "Belum ada agenda"}</h4>
            <p>{berikutnya ? `${berikutnya.tempat} · ${hari === 0 ? "hari ini" : `${hari} hari lagi`}` : "Tambahkan agenda baru"}</p>
            <button onClick={() => bukaForm(berikutnya)}>{berikutnya ? "Lihat detail" : "Buat agenda"}</button>
          </div>}
          <form action={logout}>
            <button className="logout">
              <Icon name="logout" size={18} />
              Keluar
            </button>
          </form>
        </div>
      </aside>

      <main>
        <header className="top">
          <div>
            <h1>{aktif.label}</h1>
            <div className="date">{fmtPanjang(pd(today))}</div>
          </div>
          <div className="sp" />
          {!diInfo && <><form
            className="search"
            role="search"
            onSubmit={(e) => {
              e.preventDefault();
              router.push(`/monitoring?periode=tahun&q=${encodeURIComponent(q.trim())}`);
            }}
          >
            <Icon name="search" />
            <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Cari kegiatan atau lokasi" aria-label="Cari kegiatan" />
          </form>
          <button className="btn" onClick={() => bukaForm(null)}>
            <Icon name="plus" />
            Tambah
          </button></>}
          <div className="user">
            <div className="ava">{inisial}</div>
            <div>
              <b>{user.nama}</b>
              <small>
                {user.peran === "admin" ? "Admin" : operator ? "Operator Bank Informasi" : "Staf"}
                {user.bidang ? ` · ${user.bidang === "hukum" ? "Hukum" : "Humas"}` : ""}
              </small>
            </div>
          </div>
        </header>
        {children}
      </main>
    </div>
  );
}
