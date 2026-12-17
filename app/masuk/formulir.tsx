"use client";
import { ArrowRight, Eye, EyeOff, LoaderCircle, LockKeyhole, Mail, TriangleAlert } from "lucide-react";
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
        <span className="mi">
          <Mail aria-hidden="true" />
          <input name="email" type="email" autoComplete="username" defaultValue={hasil.email} placeholder="nama@instansi.go.id" required autoFocus />
        </span>
      </label>
      <label>
        Kata sandi
        <span className="mi mp">
          <LockKeyhole aria-hidden="true" />
          <input name="sandi" type={lihat ? "text" : "password"} autoComplete="current-password" required />
          <button type="button" aria-label={lihat ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"} onClick={() => setLihat(!lihat)}>
            {lihat ? <EyeOff aria-hidden="true" /> : <Eye aria-hidden="true" />}
          </button>
        </span>
      </label>
      {hasil.galat ? <p role="alert" className="mg"><TriangleAlert aria-hidden="true" />{hasil.galat}</p> : null}
      <button type="submit" className="mb" disabled={sibuk}>
        {sibuk ? <><LoaderCircle className="mb-p" aria-hidden="true" />Memeriksa…</> : <>Masuk<ArrowRight aria-hidden="true" /></>}
      </button>
    </form>
  );
}
