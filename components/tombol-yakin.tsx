"use client";

/** Tombol untuk aksi yang perlu dikonfirmasi dulu. */
export function TombolYakin({ aksi, id, tanya, label }: { aksi: (data: FormData) => Promise<void>; id: number; tanya: string; label: string }) {
  return (
    <form action={aksi} onSubmit={(e) => { if (!confirm(tanya)) e.preventDefault(); }}>
      <input type="hidden" name="id" value={id} />
      <button type="submit">{label}</button>
    </form>
  );
}
