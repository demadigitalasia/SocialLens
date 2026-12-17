import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import type { Db } from "../lib/db/ambil";
import * as skema from "../lib/db/skema";
import { UNIT } from "../lib/hitung/konstanta";
import { sudahWaktunya } from "../lib/sinkron/jalankan";
import { idSpreadsheet } from "../lib/sinkron/sumber";
import { hitungRencana, jumlahPerubahan, terapkanSinkron } from "../lib/sinkron/terapkan";
import { urai } from "../lib/sinkron/urai";
import { bacaXlsx, type Tab } from "../lib/sinkron/xlsx";

const JUDUL = ["NO", "PLATFORM", "EMAIL", "NAMA AKUN", "KETERANGAN", "PIC"];
const tab = (isi: Partial<Record<string, string[][]>>): Tab[] => UNIT.map((u) => ({ nama: u, baris: [JUDUL, ...(isi[u] ?? [])] }));

describe("perapian Sheets", () => {
  it("memecah platform, membaca tautan, dan memisahkan bagian serta PIC", () => {
    const { baris, ingat } = urai(
      tab({
        SETJEN: [["Biro Contoh"], ["1", "IG, FB", "a@gmai.com", "@akun_satu", "-"]],
        PEMDES: [["1", "TikTok", "", "https://www.tiktok.com/@akun_dua?x=1", "Bagian A / Budi"]],
        ITJEN: [["1", "Threads", "", "akun_tiga", ""], ["2", "X", "bukan email", "", ""]],
      }),
    );
    expect([...baris.keys()]).toEqual(["SETJEN|Instagram|akun_satu", "SETJEN|Facebook|akun_satu", "ITJEN|X|bukan email", "PEMDES|TikTok|akun_dua"]);
    expect(baris.get("SETJEN|Instagram|akun_satu")).toMatchObject({ bagian: "Biro Contoh", email: "a@gmail.com", keterangan: "" });
    expect(baris.get("PEMDES|TikTok|akun_dua")).toMatchObject({ bagian: "Bagian A", pic: "Budi", tautan: "https://www.tiktok.com/@akun_dua?x=1" });
    expect(ingat).toEqual(['ITJEN baris 2: platform "Threads" tidak dikenal, jadi dilewati.']);
  });

  it("berhenti bila tab hilang atau kolom berubah", () => {
    expect(() => urai(tab({}).slice(1))).toThrow(/SETJEN/);
    const rusak = tab({});
    rusak[0].baris = [["NO", "EMAIL"]];
    expect(() => urai(rusak)).toThrow(/Susunan kolom/);
  });
});

describe("sinkron ke database", () => {
  it("hanya menerapkan selisih Sheets dan tidak menyentuh akun manual", async () => {
    const d = drizzle(new PGlite(), { schema: skema });
    await migrate(d, { migrationsFolder: "./drizzle" });
    const db = d as unknown as Db;
    const dasar = { klaster: "persona" as const, unit: "ITJEN", platform: "X" };
    await db.insert(skema.akun).values({ ...dasar, nama: "buatan_form", kunci: "buatan_form", sumber: "manual" });
    await db.insert(skema.penertiban).values({ unit: "ITJEN", status: "Tidak ada akun" });
    const sheet = (...r: string[][]) => urai(tab({ ITJEN: r })).baris;
    const terap = async (baru: ReturnType<typeof sheet>, pakai: string[] = []) => {
      const r = await hitungRencana(db, baru);
      await terapkanSinkron(db, r, baru, "uji", new Set(pakai));
      return r;
    };
    const akun = async (nama: string) => (await db.select().from(skema.akun)).find((a) => a.nama === nama)!;

    // Pertama kali: hanya yang belum terdaftar ditambahkan.
    let r = await terap(sheet(["1", "X", "", "satu", "lama"], ["2", "X", "", "dua", ""], ["3", "X", "", "buatan_form", "dari sheets"]));
    expect([r.tambah.length, r.ubah.length, r.hapus.length]).toEqual([2, 0, 0]);
    expect((await db.select().from(skema.penertiban))[0].status).toBe("Belum ditinjau");

    // Suntingan manual bentrok dengan perubahan Sheets; "dua" hilang.
    await db.update(skema.akun).set({ keterangan: "diketik orang", diubahManualPada: new Date() });
    const kedua = sheet(["1", "X", "", "satu", "baru"]);
    r = await terap(kedua);
    expect(r.ubah[0].bentrok).toEqual({ keterangan: ["diketik orang", "baru"] });
    expect((await akun("satu")).keterangan).toBe("diketik orang");
    expect((await akun("dua")).dihapusPada).not.toBeNull();
    expect((await akun("buatan_form")).dihapusPada).toBeNull();
    expect(jumlahPerubahan(await hitungRencana(db, kedua))).toBe(0);

    // Admin memilih nilai Sheets; akun yang muncul lagi dipulihkan.
    const ketiga = sheet(["1", "X", "", "satu", "terbaru"], ["2", "X", "", "dua", ""]);
    r = await terap(ketiga, [`${(await akun("satu")).id}:keterangan`]);
    expect((await akun("satu")).keterangan).toBe("terbaru");
    expect((await akun("dua")).dihapusPada).toBeNull();
  });
});

describe("sumber dan jadwal", () => {
  it("hanya menerima tautan Google Sheets", () => {
    const id = "a".repeat(30);
    expect(idSpreadsheet(`https://docs.google.com/spreadsheets/d/${id}/edit?usp=x`)).toBe(id);
    expect(idSpreadsheet(`https://contoh.test/spreadsheets/d/${id}/edit`)).toBeNull();
    expect(idSpreadsheet(`http://docs.google.com/spreadsheets/d/${id}`)).toBeNull();
  });
  it("menjalankan sesuai jadwal", () => {
    const kini = new Date("2026-03-02T00:00:00Z");
    expect(sudahWaktunya("mati", null, kini)).toBe(false);
    expect(sudahWaktunya("harian", new Date("2026-03-01T00:01:00Z"), kini)).toBe(true);
    expect(sudahWaktunya("harian", new Date("2026-03-01T12:00:00Z"), kini)).toBe(false);
    expect(sudahWaktunya("dua-kali", new Date("2026-03-01T12:00:00Z"), kini)).toBe(true);
  });
});

// Kecocokan dengan versi lokal, pada salinan spreadsheet asli (hanya bila folder data ada di komputer ini).
const folder = process.env.DATA_AWAL;
const berkas = folder ? join(folder, "update-2026-12-17", "spreadsheet.xlsx") : "";
describe.skipIf(!berkas || !existsSync(berkas))("paritas dengan alat/sinkron.py", () => {
  it("menghasilkan baris dan peringatan yang sama persis", () => {
    const py = execFileSync(
      "python3",
      ["-c", "import json,sys; sys.path.insert(0,sys.argv[1]); import sinkron; h,i=sinkron.urai(open(sys.argv[2],'rb').read()); print(json.dumps([list(h.values()),i]))", join(folder!, "..", "alat"), berkas],
      { encoding: "utf8", maxBuffer: 20e6, env: { ...process.env, PYTHONDONTWRITEBYTECODE: "1" } },
    );
    const [barisPy, ingatPy] = JSON.parse(py) as [Record<string, string>[], string[]];
    const harapan = barisPy.map((r) => ({ unit: r.Unit, platform: r.Platform, nama: r["Nama Akun"], bagian: r.Bagian, email: r.Email, pic: r.PIC, keterangan: r.Keterangan, tautan: r.Tautan }));
    const { baris, ingat } = urai(bacaXlsx(readFileSync(berkas)));
    expect(harapan.length).toBeGreaterThan(1000);
    expect([...baris.values()]).toEqual(harapan);
    expect(ingat).toEqual(ingatPy);
  });
});
