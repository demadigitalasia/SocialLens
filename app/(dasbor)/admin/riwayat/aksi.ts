"use server";
import { revalidatePath } from "next/cache";
import { pulihkanAkun } from "@/lib/akun-hapus";
import { catat } from "@/lib/auth/audit";
import { wajibPeran } from "@/lib/auth/sesi";
import { ambilDb } from "@/lib/db/ambil";

export async function pulihkan(data: FormData) {
  const u = await wajibPeran("admin");
  const r = await pulihkanAkun(await ambilDb(), Number(data.get("id")) || 0);
  if (r) await catat(u.email, "akun-pulih", `${r.platform} ${r.nama || r.email} (${r.unit})`, { id: r.id });
  revalidatePath("/", "layout");
}
