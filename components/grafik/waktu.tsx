import { nf } from "@/lib/format";

type Gaya = React.CSSProperties & Record<`--${string}`, string | number>;

/**
 * Peta panas hari × rentang jam, dengan total per jam di atas dan total per hari di kanan.
 * Warna sel memakai gradasi oranye merek; sel terpadat diberi bingkai.
 */
export function PetaWaktu({ hari, jam, v }: { hari: string[]; jam: string[]; v: number[][] }) {
  const mx = Math.max(1, ...v.flat());
  const kol = jam.map((_, j) => v.reduce((t, r) => t + r[j], 0));
  const brs = v.map((r) => r.reduce((t, x) => t + x, 0));
  const mk = Math.max(1, ...kol);
  const mb = Math.max(1, ...brs);
  const puncak = v.flat().indexOf(mx);
  const total = brs.reduce((t, x) => t + x, 0);

  return (
    <figure className="wu" style={{ "--n": jam.length } as Gaya}>
      <div className="wu-g" role="table" aria-label="Jumlah posting per hari dan rentang jam">
        <span aria-hidden="true" />
        {kol.map((n, j) => (
          <span key={j} className="wu-a" data-tip={`Pukul ${jam[j]}: ${nf(n)} posting`} aria-hidden="true">
            <u style={{ height: `${(n / mk) * 100}%` }} />
          </span>
        ))}
        <span aria-hidden="true" />
        {v.map((r, i) => (
          <div key={hari[i]} role="row" className="wu-r">
            <span role="rowheader" className="wu-l">{hari[i].slice(0, 3)}</span>
            {r.map((n, j) => {
              const t = n / mx;
              return (
                <span
                  key={j}
                  role="cell"
                  className="wu-s"
                  data-puncak={i * jam.length + j === puncak || undefined}
                  data-gelap={t > 0.55 || undefined}
                  style={{ "--w": Math.round(8 + t * 92) + "%" } as Gaya}
                  data-tip={`${hari[i]}, pukul ${jam[j]}: ${nf(n)} posting`}
                  aria-label={`${hari[i]}, pukul ${jam[j]}: ${nf(n)} posting`}
                >
                  {n ? nf(n) : ""}
                </span>
              );
            })}
            <span className="wu-k" data-tip={`${hari[i]}: ${nf(brs[i])} posting`}>
              <u style={{ width: `${Math.max(2, (brs[i] / mb) * 28)}px` }} />
              <small>{nf(brs[i])}</small>
            </span>
          </div>
        ))}
        <span aria-hidden="true" />
        {jam.map((j) => (
          <span key={j} className="wu-j" aria-hidden="true">{j.split("–")[0]}</span>
        ))}
        <span aria-hidden="true" />
      </div>
      <figcaption>
        <span>{nf(total)} posting</span>
        <span className="wu-sk" aria-hidden="true">
          Sedikit <i /> Banyak
        </span>
      </figcaption>
    </figure>
  );
}
