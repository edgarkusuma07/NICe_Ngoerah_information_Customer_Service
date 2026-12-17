import { Dashboard } from "./dashboard";
import { ambilKegiatan } from "@/lib/data";
import { addD, hariIni, ymd } from "@/lib/kegiatan";

export default async function Page() {
  const T = hariIni();
  const L = await ambilKegiatan(ymd(new Date(T.getFullYear(), T.getMonth() - 1, 1)), ymd(addD(T, 120)));
  return <Dashboard list={L} />;
}
