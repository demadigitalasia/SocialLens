import { RincianUnit } from "@/components/rincian-unit";
export const metadata = { title: "Rincian unit | SocialLens" };
export default async function UnitDetail({ params }: { params: Promise<{ unit: string }> }) {
  const { unit } = await params;
  return <RincianUnit unit={decodeURIComponent(unit)} />;
}
