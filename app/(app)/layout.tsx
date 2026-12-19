import { AppShell } from "@/components/app-shell";
import { KegiatanProvider } from "@/components/kegiatan-provider";
import { requireUser } from "@/lib/auth";
import { ambilKegiatan } from "@/lib/data";
import { addD, pd, sekarangWita, senin, statusOf, urut, ymd } from "@/lib/kegiatan";

export default async function AppLayout({ children }: LayoutProps<"/">) {
  const user = await requireUser();
  const now = sekarangWita();
  const T = pd(now.tanggal);
  const awalBulan = new Date(T.getFullYear(), T.getMonth(), 1);
  const dari = ymd(new Date(T.getFullYear(), T.getMonth() - 2, 1));
  const sampai = ymd(addD(T, 180));
  // Operator Bank Informasi tidak memuat data kegiatan.
  const L = user.peran === "operator" ? [] : await ambilKegiatan(dari, sampai);

  const mon = ymd(senin(T)), sun = ymd(addD(senin(T), 6));
  const akhirBulan = ymd(new Date(T.getFullYear(), T.getMonth() + 1, 0));
  const hitung = {
    bulan: L.filter((a) => a.tanggal >= ymd(awalBulan) && a.tanggal <= akhirBulan).length,
    hariIni: L.filter((a) => a.tanggal === now.tanggal).length,
    minggu: L.filter((a) => a.tanggal >= mon && a.tanggal <= sun).length,
    terlambat: L.filter((a) => statusOf(a, now.stamp) === "terlambat").length,
  };
  const berikutnya = L.filter((a) => !a.selesai && `${a.tanggal} ${a.mulai}` > now.stamp).sort(urut)[0] ?? null;

  return (
    <KegiatanProvider stampAwal={now.stamp}>
      <AppShell user={{ nama: user.nama, peran: user.peran, bidang: user.bidang }} hitung={hitung} berikutnya={berikutnya}>
        {children}
      </AppShell>
    </KegiatanProvider>
  );
}
