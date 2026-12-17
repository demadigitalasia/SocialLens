import type { ReactNode } from "react";
import { Cetak } from "./cetak";

export function Kepala({ judul, sub, ekspor }: { judul: ReactNode; sub: ReactNode; ekspor?: string }) {
  return (
    <header>
      <div>
        <h1 tabIndex={-1}>{judul}</h1>
        <p>{sub}</p>
      </div>
      <div className="bt">
        {ekspor ? <a id="csv" href={ekspor} download>Ekspor CSV</a> : null}
        <Cetak />
      </div>
    </header>
  );
}
