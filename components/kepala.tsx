import { Download } from "lucide-react";
import type { ReactNode } from "react";
import { Cetak } from "./cetak";

export function Kepala({ judul, sub, ekspor }: { judul: ReactNode; sub: ReactNode; ekspor?: string }) {
  return (
    <header className="kp">
      <div>
        <h1 tabIndex={-1}>{judul}</h1>
        <p>{sub}</p>
      </div>
      <div className="bt">
        {ekspor ? (
          <a className="tb" href={ekspor} download>
            <Download aria-hidden="true" />
            Ekspor CSV
          </a>
        ) : null}
        <Cetak />
      </div>
    </header>
  );
}
