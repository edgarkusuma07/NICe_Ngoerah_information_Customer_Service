import { existsSync } from "node:fs";
import { join } from "node:path";
import type { Metadata } from "next";
import Image from "next/image";
import { LoginForm } from "./login-form";
import { SceneRumahSakit } from "@/components/scene";
import { Icon } from "@/components/icon";
import { SUPABASE_SIAP } from "@/lib/supabase/env";

export const metadata: Metadata = { title: "Masuk" };

// Foto gedung: taruh file di public/foto-rs-ngoerah.webp. Selama belum ada, ilustrasi yang tampil.
const FOTO = "/foto-rs-ngoerah.webp";
const adaFoto = () => existsSync(join(process.cwd(), "public", FOTO));

export default function Page() {
  return (
    <div className="login">
      <div className="art">
        <div className="atas">
          <div className="brand besar">
            <div className="logo"><Icon name="logo" size={34} /></div>
            <div>
              <b>NICe</b>
              <small>Ngoerah Information &amp; Customer Service</small>
            </div>
          </div>
          <div className="instansi">
            <Image src="/logo-kemenkes-rs-ngoerah.png" alt="Kemenkes RS Ngoerah" width={936} height={307} priority />
          </div>
        </div>
        <div>
          <h1>Catat, pantau, dan laporkan kegiatan divisi.</h1>
          <p>Aplikasi internal Divisi Hukum &amp; Hubungan Masyarakat RSUP Prof. Ngoerah.</p>
          {adaFoto() ? (
            <Image className="foto" src={FOTO} alt="Gedung RSUP Prof. Ngoerah" width={1920} height={1080} priority />
          ) : (
            <SceneRumahSakit />
          )}
        </div>
      </div>
      <div className="box">
        <div className="card">
          <h2>Masuk</h2>
          <p className="sub" style={{ marginBottom: 20 }}>Gunakan akun yang diberikan admin divisi.</p>
          {!SUPABASE_SIAP && (
            <div className="err" style={{ marginBottom: 16 }}>
              Supabase belum dikonfigurasi. Salin <b>.env.example</b> menjadi <b>.env.local</b> lalu isi URL dan key project Supabase (lihat README).
            </div>
          )}
          <LoginForm />
        </div>
      </div>
    </div>
  );
}
