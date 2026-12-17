import { ChevronLeft, ChevronRight, LayoutGrid } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Batang, Kartu, Kpi, Status } from "@/components/grafik/dasar";
import { Kepala } from "@/components/kepala";
import { ambilData } from "@/lib/data";
import { ada, nf, tgl, v0 } from "@/lib/format";
import { tautan } from "@/lib/hitung/akun";

export async function ProfilAkun({ id }: { id: number }) {
  const { A } = await ambilData();
  const r = A.find((x) => x.id === id);
  if (!r) notFound();
  // Urutan di platform yang sama, untuk tombol sebelumnya dan berikutnya.
  const sp = A.filter((x) => x.p === r.p).sort((a, b) => (b.fol ?? -1) - (a.fol ?? -1));
  const ke = sp.indexOf(r);
  const seb = sp[(ke - 1 + sp.length) % sp.length];
  const ber = sp[(ke + 1) % sp.length];
  const pp = `?p=${encodeURIComponent(r.p)}`;
  const s = A.filter((x) => x.p === r.p && ada(x.fol)).sort((a, b) => (b.fol ?? 0) - (a.fol ?? 0));
  const l = A.filter((x) => x.u === r.u && x !== r).sort((a, b) => (b.fol ?? 0) - (a.fol ?? 0));
  const k = tautan(r);
  const er = ada(r.int) && (r.fol ?? 0) >= 100 ? ((r.int! / r.fol!) * 100).toLocaleString("id-ID", { maximumFractionDigits: 2 }) + "%" : "";
  const nb = " ";
  const mxl = Math.max(...l.map((y) => y.fol || 0), 0);
  return (
    <>
      <Kepala judul={r.h} sub={`${r.p}, ${r.u}${r.s ? ", " + r.s : ""}`} />
      <div className="f ru-nav pf-nav">
        <Link href={`/official/profil${pp}`} className="pf-kembali"><LayoutGrid aria-hidden="true" />Semua akun {r.p}</Link>
        <Link href={`/official/profil/${seb.id}${pp}`} className="ru-pn" aria-label={`Akun sebelumnya: ${seb.h}`} data-tip={seb.h}><ChevronLeft aria-hidden="true" /></Link>
        <Link href={`/official/profil/${ber.id}${pp}`} className="ru-pn" aria-label={`Akun berikutnya: ${ber.h}`} data-tip={ber.h}><ChevronRight aria-hidden="true" /></Link>
        <p className="ru-ps"><span><b>#{ke + 1}</b> dari {sp.length} akun Official di {r.p} menurut pengikut</span></p>
      </div>
      <div className="g">
        <Kpi judul="Pengikut" nilai={v0(r.fol) || nb} sub={ada(r.fol) ? `Urutan ${s.indexOf(r) + 1} dari ${s.length} akun Official di ${r.p}` : "Tidak terbaca"} />
        <Kpi judul="Jumlah posting" nilai={v0(r.n) || nb} sub={ada(r.p30) ? `${nf(r.p30!)} dalam 30 hari terakhir` : "Posting 30 hari tidak terbaca"} />
        <Kpi judul="Interaksi per posting" nilai={v0(r.int) || nb} sub={er ? er + " dari pengikut" : ada(r.int) ? "Pengikut di bawah 100, persentase tidak dihitung" : "Tidak terbaca"} />
        <Kpi judul="Status" nilai={<span style={{ fontSize: 20 }}><Status st={r.st} /></span>} sub={r.why} />
        <Kartu c="c6" judul="Identitas dan pengelola" catatan="Dari Google Sheets dan hasil pencarian.">
          <dl>
            <dt>Tautan</dt><dd>{k ? <a href={k} target="_blank" rel="noopener noreferrer">Buka di {r.p}</a> : "Belum ada, lengkapi username"}</dd>
            <dt>PIC</dt><dd>{r.c || nb}</dd>
            <dt>Email</dt><dd>{r.e ? "Tercatat" : nb}</dd>
            <dt>Konfirmasi unit</dt><dd>{r.v ? "Belum dikonfirmasi" : "Tidak ditandai"}</dd>
            <dt>Dasar label Official</dt><dd>{r.w}</dd>
            <dt>Posting terakhir</dt><dd>{r.last ? tgl(r.last) : nb}</dd>
            <dt>Diperiksa</dt><dd>{r.cek ? tgl(r.cek) : nb}</dd>
            <dt>Tindak lanjut</dt><dd><b>{r.todo}</b></dd>
          </dl>
        </Kartu>
        <Kartu c="c6" judul={`Akun lain di ${r.u}`} catatan="Diurutkan dari pengikut terbanyak.">
          {l.length ? l.slice(0, 10).map((x) => (
            <Batang key={x.id} l={`${x.h} · ${x.p}`} v={x.fol || 0} mx={mxl} href={`/official/profil/${x.id}?p=${encodeURIComponent(x.p)}`}
              tip={`${x.p}: ${ada(x.fol) ? nf(x.fol!) + " pengikut" : "pengikut tidak terbaca"}`} />
          )) : "Tidak ada akun lain."}
        </Kartu>
      </div>
    </>
  );
}
