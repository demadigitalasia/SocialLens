import Image from "next/image";
import { redirect } from "next/navigation";
import { penggunaSaatIni } from "@/lib/auth/sesi";
import { FormulirMasuk } from "./formulir";
import "./masuk.css";

export const dynamic = "force-dynamic";
export const metadata = { title: "Masuk · SocialLens" };

export default async function Masuk({ searchParams }: { searchParams: Promise<{ ke?: string }> }) {
  if (await penggunaSaatIni()) redirect("/");
  const { ke } = await searchParams;
  return (
    <main className="ms">
      <section>
        <Image src="/logo-sociallens.png" alt="SocialLens" width={152} height={51} priority />
        <h1>Masuk</h1>
        <FormulirMasuk ke={ke} />
      </section>
    </main>
  );
}
