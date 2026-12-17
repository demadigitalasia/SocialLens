import { notFound } from "next/navigation";
import { ProfilAkun } from "@/components/profil-akun";

export const metadata = { title: "Profil akun | SocialLens" };
export default async function ProfilById({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^\d{1,9}$/.test(id)) notFound();
  return <ProfilAkun id={Number(id)} />;
}
