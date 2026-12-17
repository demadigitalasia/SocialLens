"use client";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useRef, useState } from "react";

type Bidang =
  | { nama: string; jenis: "cari"; label: string; placeholder: string }
  | { nama: string; jenis: "pilih"; label: string; pilihan: [string, string][] };

/** Saringan yang disimpan di alamat halaman, jadi bisa dibagikan dan dipakai ekspor CSV. */
export function Saringan({ bidang, tetap = [] }: { bidang: Bidang[]; tetap?: string[] }) {
  const router = useRouter();
  const path = usePathname();
  const sp = useSearchParams();
  const [versi, setVersi] = useState(0);
  const waktu = useRef<ReturnType<typeof setTimeout>>(undefined);

  const ubah = (nama: string, nilai: string) => {
    const q = new URLSearchParams(sp.toString());
    if (nilai) q.set(nama, nilai);
    else q.delete(nama);
    q.delete("h");
    router.replace(`${path}${q.size ? "?" + q : ""}`, { scroll: false });
  };
  const reset = () => {
    setVersi((v) => v + 1);
    const q = new URLSearchParams();
    for (const k of tetap) if (sp.get(k)) q.set(k, sp.get(k)!);
    router.replace(`${path}${q.size ? "?" + q : ""}`, { scroll: false });
  };

  return (
    <div className="f">
      {bidang.map((b) =>
        b.jenis === "cari" ? (
          <input key={b.nama + versi} type="search" aria-label={b.label} placeholder={b.placeholder}
            defaultValue={sp.get(b.nama) ?? ""} maxLength={100}
            onChange={(e) => {
              clearTimeout(waktu.current);
              const v = e.target.value;
              waktu.current = setTimeout(() => ubah(b.nama, v), 250);
            }} />
        ) : (
          <select key={b.nama} aria-label={b.label} value={sp.get(b.nama) ?? ""} onChange={(e) => ubah(b.nama, e.target.value)}>
            <option value="">{b.label}</option>
            {b.pilihan.map(([k, t]) => <option key={k} value={k}>{t}</option>)}
          </select>
        ),
      )}
      <button type="button" onClick={reset}>Atur ulang</button>
    </div>
  );
}
