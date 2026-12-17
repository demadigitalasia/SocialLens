"use client";
import Link from "next/link";
import { useActionState } from "react";
import { gantiSandi, type HasilGanti } from "./aksi";

export function FormulirGanti({ wajib }: { wajib: boolean }) {
  const [hasil, aksi, sibuk] = useActionState<HasilGanti, FormData>(gantiSandi, {});
  return (
    <form action={aksi} className="mf">
      <label>
        Kata sandi lama
        <input name="lama" type="password" autoComplete="current-password" required />
      </label>
      <label>
        Kata sandi baru (minimal 12 karakter)
        <input name="baru" type="password" autoComplete="new-password" minLength={12} required />
      </label>
      <label>
        Ulangi kata sandi baru
        <input name="ulang" type="password" autoComplete="new-password" minLength={12} required />
      </label>
      {hasil.galat ? <p role="alert" className="mg">{hasil.galat}</p> : null}
      <button type="submit" className="mb" disabled={sibuk}>{sibuk ? "Menyimpan…" : "Simpan"}</button>
      {wajib ? null : <Link href="/">Kembali</Link>}
    </form>
  );
}
