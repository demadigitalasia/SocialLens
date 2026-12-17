"use client";
import { useEffect } from "react";
import { Kosong } from "@/components/kosong";

export default function Galat({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);
  return (
    <section className="c">
      <Kosong jenis="galat" judul="Halaman gagal dimuat">
        Data tidak terbaca, mungkin koneksi ke database terputus sebentar.
        <button type="button" className="ut" onClick={() => retry()}>Coba lagi</button>
      </Kosong>
    </section>
  );
}
