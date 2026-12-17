import { asc } from "drizzle-orm";
import { Kartu } from "@/components/grafik/dasar";
import { Kepala } from "@/components/kepala";
import { wajibPeran } from "@/lib/auth/sesi";
import { ambilDb } from "@/lib/db/ambil";
import { pengguna } from "@/lib/db/skema";
import { ubahPengguna } from "./aksi";
import { FormBaru } from "./form-baru";

export const metadata = { title: "Pengguna | SocialLens" };

export default async function Pengguna() {
  const saya = await wajibPeran("admin");
  const daftar = await (await ambilDb()).select().from(pengguna).orderBy(asc(pengguna.id));
  return (
    <>
      <Kepala judul="Pengguna" sub="Siapa yang boleh masuk dan apa yang boleh dilakukan. Hanya Admin." />
      <div className="g">
        <Kartu judul="Tambah pengguna" catatan="Pengguna wajib mengganti kata sandi sementara saat masuk pertama.">
          <FormBaru />
        </Kartu>
        <Kartu judul={`Daftar pengguna (${daftar.length})`}>
          <div className="sc">
            <table>
              <thead>
                <tr><th>Nama</th><th>Email</th><th>Peran</th><th>Status</th><th>Tindakan</th></tr>
              </thead>
              <tbody>
                {daftar.map((u) => (
                  <tr key={u.id}>
                    <th>{u.nama}{u.id === saya.id ? " (Anda)" : ""}</th>
                    <td>{u.email}</td>
                    <td>
                      <form action={ubahPengguna} className="fi">
                        <input type="hidden" name="id" value={u.id} />
                        <input type="hidden" name="aksi" value="peran" />
                        <select name="peran" defaultValue={u.peran} aria-label={`Peran ${u.email}`}>
                          <option value="pembaca">Pembaca</option>
                          <option value="editor">Editor</option>
                          <option value="admin">Admin</option>
                        </select>
                        <button type="submit">Simpan</button>
                      </form>
                    </td>
                    <td>{u.aktif ? "Aktif" : "Nonaktif"}{u.wajibGanti ? " · wajib ganti sandi" : ""}</td>
                    <td>
                      <form action={ubahPengguna} className="fi">
                        <input type="hidden" name="id" value={u.id} />
                        <input type="hidden" name="aksi" value={u.aktif ? "nonaktif" : "aktif"} />
                        <button type="submit">{u.aktif ? "Nonaktifkan" : "Aktifkan"}</button>
                      </form>
                      <form action={ubahPengguna} className="fi">
                        <input type="hidden" name="id" value={u.id} />
                        <input type="hidden" name="aksi" value="reset" />
                        <input name="sandi" type="text" minLength={12} placeholder="Kata sandi sementara baru" autoComplete="off" aria-label={`Kata sandi sementara untuk ${u.email}`} required />
                        <button type="submit">Atur ulang</button>
                      </form>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Kartu>
      </div>
    </>
  );
}
