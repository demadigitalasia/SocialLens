import Image from "next/image";
import { wajibMasuk } from "@/lib/auth/sesi";
import { FormulirGanti } from "./formulir";
import "../masuk/masuk.css";

export const dynamic = "force-dynamic";
export const metadata = { title: "Ganti kata sandi · SocialLens" };

export default async function Profil() {
  const u = await wajibMasuk({ bolehWajibGanti: true });
  return (
    <main className="ms ms-1">
      <section className="ms-fm">
        <div className="ms-kt">
          <Image src="/logo-sociallens.png" alt="SocialLens" width={152} height={51} priority />
          <h1>Ganti kata sandi</h1>
          <p className="ms-sb">
            {u.wajibGanti ? "Anda wajib mengganti kata sandi sebelum melanjutkan." : u.email}
          </p>
          <FormulirGanti wajib={u.wajibGanti} />
        </div>
      </section>
    </main>
  );
}
