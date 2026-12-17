"use client";
import { useRouter } from "next/navigation";

export type Opsi = { grup?: string; nilai: string; label: string };

export function PilihNavigasi({ opsi, nilai, label }: { opsi: Opsi[]; nilai: string; label: string }) {
  const router = useRouter();
  const grup = [...new Set(opsi.map((o) => o.grup ?? ""))];
  return (
    <select aria-label={label} value={nilai} onChange={(e) => router.push(e.target.value)}>
      {grup.map((g) => {
        const isi = opsi.filter((o) => (o.grup ?? "") === g).map((o) => <option key={o.nilai} value={o.nilai}>{o.label}</option>);
        return g ? <optgroup key={g} label={g}>{isi}</optgroup> : isi;
      })}
    </select>
  );
}
