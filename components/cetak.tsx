"use client";
import { Printer } from "lucide-react";

export function Cetak() {
  return (
    <button type="button" className="tb" onClick={() => print()}>
      <Printer aria-hidden="true" />
      Cetak PDF
    </button>
  );
}
