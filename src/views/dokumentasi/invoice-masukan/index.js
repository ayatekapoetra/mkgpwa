"use client";

import DocPage from "../DocPage";
import SecRingkasan from "./sec-ringkasan";
import SecAlur from "./sec-alur";
import SecForm from "./sec-form";
import SecEntry from "./sec-entry";
import SecHitung from "./sec-hitung";
import SecKasus from "./sec-kasus";
import SecErrorFaq from "./sec-error-faq";

/** Dokumentasi Invoice Masukan. */
export default function DokumentasiInvoiceMasukan() {
  return (
    <DocPage slug="invoice-masukan">
      <SecRingkasan />
      <SecAlur />
      <SecForm />
      <SecEntry />
      <SecHitung />
      <SecKasus />
      <SecErrorFaq />
    </DocPage>
  );
}
