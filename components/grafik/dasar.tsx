import Link from "next/link";
import { Fragment, type ReactNode } from "react";
import { Activity, AlertTriangle, BarChart3, Building2, CheckCircle2, Cpu, Info, KeyRound, List, MessageSquare, UserRound } from "lucide-react";
import { STATUS, IKON_STATUS } from "@/lib/hitung/akun";
import { nf, pc, sum } from "@/lib/format";

export const warna = (P: string[], p: string) => `var(--p${P.indexOf(p)})`;
type Gaya = React.CSSProperties & Record<`--${string}`, string | number>;

export function Status({ st }: { st: number }) {
  return (
    <span className="st" style={{ "--x": `var(--c${st})` } as Gaya}>
      <i className={`x${st}`} aria-hidden="true">{IKON_STATUS[st]}</i>
      {STATUS[st]}
    </span>
  );
}

export function Kartu({ c = "", judul, catatan, aksi, children }: { c?: string; judul: ReactNode; catatan?: ReactNode; aksi?: [string, string]; children: ReactNode }) {
  return (
    <section className={`c ${c}`}>
      {aksi ? (
        <div className="ck">
          <h3>{judul}</h3>
          <Link href={aksi[1]} className="ca">{aksi[0]} <span aria-hidden="true">→</span></Link>
        </div>
      ) : (
        <h3>{judul}</h3>
      )}
      <p className="no">{catatan}</p>
      {children}
    </section>
  );
}

const IKON_KPI: Record<string, typeof Activity> = {
  "Official aktif": Activity, Aktif: Activity, Status: Activity, Akun: List, Pengikut: UserRound, "Pengikut yang dipegang": UserRound,
  "Pengikut di akun berhenti": AlertTriangle, "Jumlah posting": BarChart3, "Interaksi per posting": MessageSquare,
  "Perlu konfirmasi": CheckCircle2, "Di luar Google Sheets": Info, "Unit terkait": Building2,
  "Kunci API": KeyRound, Model: Cpu, "Panggilan 30 hari": MessageSquare,
};

export function Kpi({ judul, nilai, sub, kelas = "", tambahan }: { judul: string; nilai: ReactNode; sub: ReactNode; kelas?: string; tambahan?: ReactNode }) {
  const Ikon = IKON_KPI[judul];
  return (
    <div className="c c3 k">
      <span className={kelas}>{Ikon ? <Ikon aria-hidden="true" /> : null}{judul}</span>
      <b>{nilai}</b>
      <small>{sub}</small>
      {tambahan}
    </div>
  );
}

export function Batang({ l, v, mx, kelas = "", href, tip }: { l: string; v: number; mx: number; kelas?: string; href?: string; tip?: string }) {
  const isi = (
    <>
      <span>{l}</span>
      <i>{v && mx ? <u style={{ width: `${(v / mx) * 100}%` }} /> : null}</i>
      <em>{nf(v)}</em>
    </>
  );
  const t = tip ?? `${l}: ${nf(v)}`;
  return href ? (
    <Link href={href} className={`r ${kelas}`} data-tip={t}>{isi}</Link>
  ) : (
    <div className={`r ${kelas}`} data-tip={t}>{isi}</div>
  );
}

export function Tumpuk({ a }: { a: { st: number }[] }) {
  return (
    <div className="sk">
      {STATUS.map((s, i) => {
        const n = a.filter((r) => r.st === i).length;
        return n ? <i key={i} style={{ flex: `${n} 1 0`, background: `var(--c${i})` }} data-tip={`${s}: ${n} akun`} /> : null;
      })}
    </div>
  );
}

export function Legenda() {
  return (
    <div className="lg">
      {STATUS.map((s, i) => (
        <span key={s}><i style={{ background: `var(--c${i})` }} />{s}</span>
      ))}
    </div>
  );
}

const TERTIB: Record<string, string> = { "Belum ditinjau": "b", "Sedang ditinjau": "s", Selesai: "y", "Tidak ada akun": "n" };

/** Status penertiban sebagai label berwarna. Status lain ditampilkan netral. */
export function PilTertib({ st }: { st: string }) {
  return <span className="pt" data-s={TERTIB[st] ?? "n"}><i aria-hidden="true" />{st}</span>;
}

type Kolom = ReactNode | { nu: ReactNode };
const kolomAngka = (x: Kolom): x is { nu: ReactNode } => typeof x === "object" && x !== null && "nu" in x;

/** Nama platform dengan titik warnanya. */
export function Plat({ p, P }: { p: string; P: string[] }) {
  return <span className="pf" style={{ "--x": warna(P, p) } as Gaya}><i aria-hidden="true" />{p}</span>;
}

export function Tabel({ kepala, children, kelas = "w" }: { kepala: Kolom[]; children: ReactNode; kelas?: string }) {
  return (
    <div className="sc" tabIndex={0}>
      <table className={kelas}>
        <thead>
          <tr>
            {kepala.map((x, i) =>
              kolomAngka(x) ? <th key={i} className="nu">{x.nu}</th> : <th key={i}>{x}</th>,
            )}
          </tr>
        </thead>
        <tbody>{children}</tbody>
      </table>
    </div>
  );
}

export function PetaPanas({ kepala, baris, warnaVar }: { kepala: string[]; baris: [string, number[]][]; warnaVar: string }) {
  const mx = Math.max(1, ...baris.flatMap((r) => r[1]));
  return (
    <div className="sc" tabIndex={0}>
      <table className="hm">
        <thead>
          <tr><th></th>{kepala.map((x) => <th key={x}>{x}</th>)}</tr>
        </thead>
        <tbody>
          {baris.map(([l, v]) => (
            <tr key={l}>
              <th>{l}</th>
              {v.map((n, i) => (
                <td
                  key={i}
                  data-nol={!n || undefined}
                  data-gelap={n / mx > 0.55 || undefined}
                  style={{ "--x": `var(${warnaVar})`, "--w": `${Math.round(10 + (90 * n) / mx)}%` } as Gaya}
                  data-tip={`${l}, ${kepala[i]}: ${nf(n)}`}
                >
                  {n ? nf(n) : <span aria-label="0">·</span>}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function Donat({ a, total, tengah }: { a: [string, number, string][]; total: number; tengah: ReactNode }) {
  const R = 70, K = 2 * Math.PI * R;
  const awal = a.map((_, i) => a.slice(0, i).reduce((t, x) => t + (x[1] / total) * K, 0));
  return (
    <div className="dn">
      <svg viewBox="0 0 180 180" role="img" aria-label={a.map((x) => `${x[0]} ${pc(x[1], total)}`).join(", ")}>
        {a.map(([l, v, x], i) => {
          const n = (v / total) * K;
          const o = awal[i];
          return (
            <circle key={l} cx="90" cy="90" r={R} fill="none" stroke={x} strokeWidth="26"
              strokeDasharray={`${Math.max(0, n - 2)} ${K}`} strokeDashoffset={-o} transform="rotate(-90 90 90)"
              data-tip={`${l}: ${nf(v)} (${pc(v, total)})`} />
          );
        })}
      </svg>
      <div className="dc">{tengah}</div>
    </div>
  );
}

export function Ukur({ n, t, sub }: { n: number; t: number; sub: string }) {
  const K = Math.PI * 80;
  const sudut = (k: number) => Math.PI * (1 - k);
  return (
    <div className="gg" data-tip={`${nf(n)} dari ${nf(t)} akun`}>
      <svg viewBox="0 0 200 112" role="img" aria-label={pc(n, t)}>
        <defs>
          <linearGradient id="ukur-g" x1="0" x2="1" y1="0" y2="0">
            <stop offset="0" stopColor="#ffb27a" />
            <stop offset="1" stopColor="var(--cta)" />
          </linearGradient>
        </defs>
        <path d="M20 102A80 80 0 0 1 180 102" fill="none" stroke="var(--tr)" strokeWidth="16" strokeLinecap="round" />
        {n ? <path d="M20 102A80 80 0 0 1 180 102" fill="none" stroke="url(#ukur-g)" strokeWidth="16" strokeLinecap="round" strokeDasharray={`${(n / t) * K} ${K}`} /> : null}
        {[0.25, 0.5, 0.75].map((k) => (
          <line key={k} x1={100 + 62 * Math.cos(sudut(k))} y1={102 - 62 * Math.sin(sudut(k))} x2={100 + 56 * Math.cos(sudut(k))} y2={102 - 56 * Math.sin(sudut(k))} stroke="var(--z2)" strokeWidth="2" strokeLinecap="round" />
        ))}
      </svg>
      <div><b>{pc(n, t)}</b><small>{sub}</small></div>
    </div>
  );
}

const skala = (m: number) => {
  const e = 10 ** Math.floor(Math.log10(m || 1));
  return [1, 2, 4, 5, 10].map((x) => x * e).find((x) => x >= m) || m;
};

export function Area({ L, v, sat }: { L: string[]; v: number[]; sat: string }) {
  const m = skala(Math.max(...v)), n = v.length;
  const q = v.map((y, i) => [((i + 0.5) / n) * 100, 100 - (y / m) * 100]);
  const ln = q.map((z) => z.join(" ")).join("L");
  const mx = v.indexOf(Math.max(...v));
  return (
    <div className="pl">
      <div className="yt">{[0, 0.5, 1].map((k) => <span key={k} style={{ top: `${100 - k * 100}%` }}>{nf(m * k)}</span>)}</div>
      <div className="pa">
        {[0, 50].map((y) => <div key={y} className="gl" style={{ top: `${y}%` }} />)}
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          <path d={`M${q[0][0]} 100L${ln}L${q[n - 1][0]} 100Z`} fill="var(--b)" stroke="none" opacity=".13" />
          <path d={`M${ln}`} stroke="var(--b)" strokeWidth="2" vectorEffect="non-scaling-stroke" />
        </svg>
        <div className="hv">
          {v.map((y, i) => (
            <span key={i} data-tip={`${L[i]}: ${nf(y)} ${sat}`}>
              <i className={i === mx ? "mx" : ""} style={{ top: `${q[i][1]}%` }} />
              {i === mx ? <em style={{ top: `${q[i][1]}%` }}>{nf(y)}</em> : null}
            </span>
          ))}
        </div>
      </div>
      <div className="xt">{L.map((l) => <span key={l}>{l}</span>)}</div>
    </div>
  );
}

export function Kolom({ a, sat, w }: { a: [string, number][]; sat: string; w: string }) {
  const m = Math.max(1, ...a.map((x) => x[1]));
  return (
    <>
      <div className="kl">
        {a.map(([l, v]) => (
          <div key={l} data-tip={`${l}: ${nf(v)} ${sat}`}>
            {nf(v)}
            <u style={{ height: `${(v / m) * 82}%`, "--x": v === m ? w : `color-mix(in srgb,${w} 42%,var(--s))` } as Gaya} />
          </div>
        ))}
      </div>
      <div className="kx">{a.map(([l]) => <span key={l}>{l}</span>)}</div>
    </>
  );
}

export function Peta({ a }: { a: [string, number, string][] }) {
  const W = 220, H = 100;
  const o: [[string, number, string], number, number, number, number][] = [];
  let q = a.filter((x) => x[1] > 0).sort((x, y) => y[1] - x[1]);
  let x = 0, y = 0, w = W, h = H;
  const S = sum(q, (z) => z[1]);
  const k = (W * H) / S;
  const maks = a.reduce((m, r) => Math.max(m, r[1]), 1);
  while (q.length) {
    const sd = Math.min(w, h);
    const bk = (r: typeof q) => {
      const t = sum(r, (z) => z[1]) * k;
      return Math.max(...r.map((z) => Math.max((sd * sd * z[1] * k) / (t * t), (t * t) / (sd * sd * z[1] * k))));
    };
    const r = [q[0]];
    let i = 1;
    while (i < q.length && bk([...r, q[i]]) <= bk(r)) r.push(q[i++]);
    const t = (sum(r, (z) => z[1]) * k) / sd;
    let g = 0;
    for (const z of r) {
      const e = (z[1] * k) / t;
      o.push(w >= h ? [z, x, y + g, t, e] : [z, x + g, y, e, t]);
      g += e;
    }
    if (w >= h) { x += t; w -= t; } else { y += t; h -= t; }
    q = q.slice(r.length);
  }
  const urut = a.filter((z) => z[1] > 0).sort((x, y) => y[1] - x[1]);
  return (
    <div className="tmw">
      <div className="tm">
        {o.map(([z, X, Y, ww, hh], i) => {
          const kk = Math.round(14 + 62 * Math.sqrt(z[1] / maks));
          return (
            <Link key={z[0]} href={z[2]} aria-label={`${z[0]}: ${nf(z[1])} pengikut`} data-gelap={kk >= 45 ? "" : undefined}
              data-tip={`${z[0]}: ${nf(z[1])} pengikut (${pc(z[1], S)})`}
              style={{ left: `${(X / W) * 100}%`, top: `${(Y / H) * 100}%`, width: `${(ww / W) * 100}%`, height: `${(hh / H) * 100}%`, "--k": `${kk}%`, "--d": `${i * 35}ms` } as Gaya}>
              <div><b>{z[0]}</b><small>{nf(z[1])}</small><em>{pc(z[1], S)}</em></div>
            </Link>
          );
        })}
      </div>
      <ol className="tml" aria-label="Urutan unit">
        {urut.map(([l, v, h]) => (
          <li key={l}>
            <Link href={h} data-tip={`${l}: ${nf(v)} pengikut`}>
              <span>{l}</span><em>{nf(v)}</em><small>{pc(v, S)}</small>
              <i aria-hidden="true"><u style={{ width: `${(v / urut[0][1]) * 100}%` }} /></i>
            </Link>
          </li>
        ))}
      </ol>
    </div>
  );
}

type A ={ i: number; id: number; h: string; p: string; u: string; fol: number | null; st: number; int?: number | null };

export function Lolipop({ a, mx, P, garis }: { a: A[]; mx: number; P: string[]; garis?: number }) {
  return (
    <div className="lps">
      {a.map((r, i) => (
        <Link key={r.id} className="lp" href={`/official/profil/${r.id}`} style={{ "--x": warna(P, r.p) } as Gaya} data-garis={garis && i === garis ? "" : undefined}
          data-tip={`${r.p}, ${r.u}: ${nf(r.fol ?? 0)} pengikut, ${STATUS[r.st].toLowerCase()}`}>
          <span>
            <q>{i + 1}</q>
            <span>{r.h}<small>{r.p} · {r.u}{r.st ? <s data-st={r.st}>{STATUS[r.st]}</s> : null}</small></span>
          </span>
          <i><u style={{ width: `${((r.fol ?? 0) / mx) * 100}%` }} /></i>
          <em>{nf(r.fol ?? 0)}</em>
        </Link>
      ))}
    </div>
  );
}

export function Sebar({ p, a, P }: { p: string; a: A[]; P: string[] }) {
  const X = (v: number) => (Math.log10(v) / 5.5) * 100;
  const Y = (v: number) => (Math.log10(v + 1) / 4) * 100;
  return (
    <div>
      <h4 style={{ "--x": warna(P, p) } as Gaya}><i className="dot" />{p}<small>{a.length} akun</small></h4>
      <div className="sp" style={{ "--x": warna(P, p) } as Gaya}>
        {([[10, "10"], [1e3, "1rb"], [1e5, "100rb"]] as const).map(([v, t]) => <span key={t} className="x" style={{ left: `${X(v)}%` }}>{t}</span>)}
        {([[0, "0"], [10, "10"], [100, "100"], [1e3, "1rb"], [1e4, "10rb"]] as const).map(([v, t]) => (
          <Fragment key={t}>
            <div className="gl" style={{ bottom: `${Math.min(100, Y(v))}%` }} />
            <span className="y" style={{ bottom: `${Math.min(100, Y(v))}%` }}>{t}</span>
          </Fragment>
        ))}
        {a.map((r) => (
          <Link key={r.id} href={`/official/profil/${r.id}`} aria-label={r.h}
            style={{ left: `${X(r.fol ?? 1)}%`, bottom: `${Y(r.int ?? 0)}%` }}
            data-tip={`${r.h}, ${r.u}: ${nf(r.fol ?? 0)} pengikut, ${nf(r.int ?? 0)} interaksi per posting`} />
        ))}
      </div>
    </div>
  );
}
