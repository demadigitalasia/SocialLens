import { describe, expect, it } from "vitest";
import { cocokSandi, hashSandi, HASH_TIRUAN, periksaSandi } from "../lib/auth/kata-sandi";

describe("kata sandi", () => {
  it("menolak kata sandi pendek dan menerima yang cukup panjang", () => {
    expect(periksaSandi("pendek")).toMatch(/minimal 12/);
    expect(periksaSandi("a".repeat(12))).toBeNull();
    expect(periksaSandi("a".repeat(201))).toMatch(/terlalu panjang/);
  });

  it("hash tidak memuat kata sandi dan berbeda tiap pembuatan", async () => {
    const a = await hashSandi("kata-sandi-uji-123");
    const b = await hashSandi("kata-sandi-uji-123");
    expect(a).not.toContain("kata-sandi-uji-123");
    expect(a).not.toBe(b);
  });

  it("mencocokkan kata sandi yang benar saja", async () => {
    const h = await hashSandi("kata-sandi-uji-123");
    expect(await cocokSandi("kata-sandi-uji-123", h)).toBe(true);
    expect(await cocokSandi("kata-sandi-uji-124", h)).toBe(false);
    expect(await cocokSandi("apa-saja", HASH_TIRUAN)).toBe(false);
    expect(await cocokSandi("apa-saja", "bukan-hash")).toBe(false);
  });
});
