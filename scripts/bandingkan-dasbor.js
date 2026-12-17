/**
 * Pembanding angka halaman Next.js dengan dashboard-akun.html lokal.
 * Cara pakai (hanya di komputer lokal; berkas lama berisi email dan PIC, jangan di-commit):
 *   1. Salin dashboard-akun.html ke public/lama-sementara.html
 *   2. Jalankan `pnpm dev` dengan DATA_AWAL diisi, buka halaman mana pun
 *   3. Tempel isi berkas ini di konsol browser
 *   4. Hapus public/lama-sementara.html
 * Hasil yang diharapkan: semua baris SAMA (selisih hanya bila teks penjelasan memuat angka).
 */
(async () => {
  const norm = (t) => t.replace(/\s+/g, " ").trim();
  const angka = (t) => (t.match(/\d[\d.,]*/g) || []).map((x) => x.replace(/[.,]+$/, ""));
  const muat = async (src, sel) => {
    const f = document.createElement("iframe");
    f.style.cssText = "position:fixed;left:-9999px;width:1400px;height:900px";
    f.src = src;
    document.body.appendChild(f);
    await new Promise((r) => (f.onload = r));
    await new Promise((r) => setTimeout(r, 900));
    const t = f.contentDocument.querySelector(sel).innerText;
    f.remove();
    return t;
  };
  const pasang = [
    ["#beranda", "/"], ["#akun", "/official"], ["#analisis", "/official/analisis"], ["#konfirmasi", "/official/konfirmasi"],
    ["#non", "/persona"], ["#unit/IPDN", "/persona/unit/IPDN"], ["#risiko", "/persona/risiko"], ["#instansi", "/persona/instansi"],
    ["#penertiban", "/persona/penertiban"], ["#metode", "/metode"], ["#persona", "/persona/daftar"],
    ["#akun?u=BPSDM&p=Instagram", "/official?u=BPSDM&p=Instagram"], ["#profil/5", "/official/profil/6"], ["#persona/TikTok", "/persona/daftar?p=TikTok"],
  ];
  const hasil = [];
  for (const [h, u] of pasang) {
    const na = angka(norm(await muat("/lama-sementara.html" + h, "#m")));
    const nb = angka(norm(await muat(u, "main")));
    const beda = [];
    for (let i = 0; i < Math.max(na.length, nb.length) && beda.length < 5; i++) if (na[i] !== nb[i]) beda.push(`${i}:${na[i]}≠${nb[i]}`);
    hasil.push(`${h} lama=${na.length} baru=${nb.length} ${beda.length ? "BEDA " + beda.join(" ") : "SAMA"}`);
  }
  console.log(hasil.join("\n"));
  return hasil;
})();
