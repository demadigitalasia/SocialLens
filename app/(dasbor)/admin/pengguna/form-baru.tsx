"use client";
import { useActionState } from "react";
import { tambahPengguna, type Hasil } from "./aksi";

export function FormBaru() {
  const [h, aksi, sibuk] = useActionState<Hasil, FormData>(tambahPengguna, {});
  return (
    <form action={aksi} className="fa">
      <label>Email<input name="email" type="email" required /></label>
      <label>Nama<input name="nama" required /></label>
      <label>
        Peran
        <select name="peran" defaultValue="pembaca">
          <option value="pembaca">Pembaca</option>
          <option value="editor">Editor</option>
          <option value="admin">Admin</option>
        </select>
      </label>
      <label>Kata sandi sementara<input name="sandi" type="text" minLength={12} autoComplete="off" required /></label>
      <button type="submit" disabled={sibuk}>{sibuk ? "Menyimpan…" : "Tambah pengguna"}</button>
      {h.galat ? <p role="alert" className="mg">{h.galat}</p> : null}
      {h.ok ? <p role="status">{h.ok}</p> : null}
    </form>
  );
}
