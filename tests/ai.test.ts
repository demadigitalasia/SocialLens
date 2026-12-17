import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { tanya } from "../lib/ai/deepseek";
import { alatHitung } from "../lib/ai/hitung";
import { bacaPengaturan, dekripsi, enkripsi, konfigurasi, pakaiJatah, simpanNilai } from "../lib/ai/pengaturan";
import type { Db } from "../lib/db/ambil";
import * as skema from "../lib/db/skema";
import { muatData } from "../lib/hitung/muat";
import { bacaDataAwal } from "../lib/impor/baca";
import { tulisDataAwal } from "../lib/impor/tulis";

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

async function baru() {
  const d = drizzle(new PGlite(), { schema: skema });
  await migrate(d, { migrationsFolder: "./drizzle" });
  return d as unknown as Db;
}

describe("kunci API", () => {
  it("disimpan terenkripsi dan tidak terbuka dengan kunci lain", async () => {
    vi.stubEnv("ENCRYPTION_KEY", Buffer.alloc(32, 1).toString("base64"));
    vi.stubEnv("DEEPSEEK_API_KEY", "");
    const db = await baru();
    await simpanNilai(db, "ai_kunci", enkripsi("kunci-uji-1234567890abcd"), true, "abcd");
    const p = await bacaPengaturan(db);
    expect(p.kunciTersimpan).not.toContain("kunci-uji");
    expect((await konfigurasi(db, "u", p)).kunci).toBe("kunci-uji-1234567890abcd");
    vi.stubEnv("ENCRYPTION_KEY", Buffer.alloc(32, 2).toString("base64"));
    expect(() => dekripsi(p.kunciTersimpan)).toThrow(/tidak bisa dibuka/);
  });

  it("menghitung batas harian per pengguna", async () => {
    const db = await baru();
    await pakaiJatah(db, "a", 1);
    await expect(pakaiJatah(db, "a", 1)).rejects.toThrow(/Batas 1/);
    await expect(pakaiJatah(db, "b", 1)).resolves.toBeUndefined();
  });
});

describe("percakapan DeepSeek", () => {
  it("menjalankan fungsi yang diminta lalu mengembalikan jawaban, menolak fungsi lain", async () => {
    const jawaban = [
      { tool_calls: [{ id: "1", function: { name: "info_data", arguments: "{}" } }, { id: "2", function: { name: "constructor", arguments: "{}" } }] },
      { content: "Selesai" },
    ];
    const kirim: { messages: { role: string; content: string }[] }[] = [];
    vi.stubGlobal("fetch", async (_: string, i: { body: string }) => {
      kirim.push(JSON.parse(i.body));
      return Response.json({ choices: [{ message: jawaban[kirim.length - 1] }], usage: { prompt_tokens: 5 } });
    });
    let token = 0;
    const r = await tanya({ kunci: "x", model: "m", catat: async (m) => void (token += m) }, [{ role: "user", content: "halo" }], { info_data: () => ({ ok: 1 }) });
    expect(r).toEqual({ jawaban: "Selesai", jejak: [{ fungsi: "info_data", argumen: {} }] });
    expect(token).toBe(10);
    expect(kirim[1].messages.filter((m) => m.role === "tool").map((m) => m.content)).toEqual(['{"ok":1}', expect.stringContaining("Panggilan tidak valid")]);
  });
});

const folder = process.env.DATA_AWAL;
describe.skipIf(!folder || !existsSync(join(folder, "..", "dashboard-akun.html")))("fungsi hitung pada data asli", () => {
  let data: Parameters<typeof alatHitung>[0];
  beforeAll(async () => {
    const db = await baru();
    await tulisDataAwal(db as never, bacaDataAwal(folder!));
    data = await muatData(db as never);
  });

  const KASUS: [string, Record<string, unknown>][] = [
    ["hitung_official", { kelompok: "unit" }],
    ["hitung_official", { kelompok: "status", tanpa_balai: true }],
    ["hitung_official", { platform: "Instagram", perlu_konfirmasi: true, kelompok: "bagian" }],
    ["daftar_official", { urut: "interaksi", batas: 25 }],
    ["daftar_official", { urut: "hari_sejak_posting", arah: "naik", unit: "BPSDM" }],
    ["hitung_persona", { kelompok: "bagian" }],
    ["hitung_persona", { kelompok: "tanda", unit: "BPSDM" }],
    ["hitung_persona", { tanda: "Tanpa email", kelompok: "platform" }],
    ["penertiban", {}],
  ];

  it("sama dengan alat/ai.py", () => {
    const py = execFileSync(
      "python3",
      ["-c", "import json,sys,os; os.chdir(sys.argv[1]); sys.path.insert(0,'alat'); import ai; print(json.dumps([ai.ALAT[n](**a) for n,a in json.loads(sys.argv[2])]))", join(folder!, ".."), JSON.stringify(KASUS)],
      { encoding: "utf8", maxBuffer: 20e6, env: { ...process.env, PYTHONDONTWRITEBYTECODE: "1" } },
    );
    const alat = alatHitung(data);
    expect(KASUS.map(([n, a]) => alat[n](a))).toEqual(JSON.parse(py));
  });

  it("tidak memuat email, PIC, atau nama akun Persona", () => {
    const alat = alatHitung(data);
    const keluaran = JSON.stringify([...KASUS.map(([n, a]) => alat[n](a)), alat.info_data()]).toLowerCase();
    expect(keluaran).not.toMatch(/[a-z0-9._-]+@[a-z0-9.-]+\.[a-z]{2,}/);
    const resmi = new Set(data.akun.map((r) => r.h.toLowerCase()));
    const bocor = data.persona.filter((r) => r.h.length >= 8 && !resmi.has(r.h.toLowerCase()) && keluaran.includes(`"${r.h.toLowerCase()}"`));
    expect(bocor).toHaveLength(0);
  });
});
