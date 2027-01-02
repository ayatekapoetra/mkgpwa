"use client";

import DocPage from "../DocPage";
import SecRingkasan from "./sec-ringkasan";
import SecAlur from "./sec-alur";
import SecForm from "./sec-form";
import SecAkuntansi from "./sec-akuntansi";
import SecKasus from "./sec-kasus";
import SecErrorFaq from "./sec-error-faq";

/** Dokumentasi PRD-P2PAP-001 FR-2.6 — Tutup Selisih Kirim. */
export default function DokumentasiTutupSelisihKirim() {
  return (
    <DocPage slug="sparepart-selisih-kirim">
      <SecRingkasan />
      <SecAlur />
      <SecForm />
      <SecAkuntansi />
      <SecKasus />
      <SecErrorFaq />
    </DocPage>
  );
}
