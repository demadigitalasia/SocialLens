"use client";
import { Eye, EyeOff } from "lucide-react";
import { useActionState, useState } from "react";
import { masuk, type HasilMasuk } from "./aksi";

export function FormulirMasuk({ ke }: { ke?: string }) {
  const [hasil, aksi, sibuk] = useActionState<HasilMasuk, FormData>(masuk, {});
  const [lihat, setLihat] = useState(false);
  return (
    <form action={aksi} className="mf">
      <input type="hidden" name="ke" value={ke ?? ""} />
      <label>
        Email
        <input name="email" type="email" autoComplete="username" defaultValue={hasil.email} required autoFocus />
      </label>
      <label>
        Kata sandi
        <span className="mp">
          <input name="sandi" type={lihat ? "text" : "password"} autoComplete="current-password" required />
          <button type="button" aria-label={lihat ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"} onClick={() => setLihat(!lihat)}>
            {lihat ? <EyeOff aria-hidden="true" /> : <Eye aria-hidden="true" />}
          </button>
        </span>
      </label>
      {hasil.galat ? <p role="alert" className="mg">{hasil.galat}</p> : null}
      <button type="submit" className="mb" disabled={sibuk}>{sibuk ? "Memeriksa…" : "Masuk"}</button>
    </form>
  );
}
