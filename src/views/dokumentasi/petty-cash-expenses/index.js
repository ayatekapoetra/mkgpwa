"use client";

import DocPage from "../DocPage";
import SecRingkasan from "./sec-ringkasan";
import SecAlur from "./sec-alur";
import SecForm from "./sec-form";
import SecSaldo from "./sec-saldo";
import SecJurnal from "./sec-jurnal";
import SecKasus from "./sec-kasus";
import SecErrorFaq from "./sec-error-faq";

/** Dokumentasi PRD-KEU-ENT-001 §18 — Petty Cash Expenses (pengeluaran kas kecil). */
export default function DokumentasiPettyCash() {
  return (
    <DocPage slug="petty-cash-expenses">
      <SecRingkasan />
      <SecAlur />
      <SecForm />
      <SecSaldo />
      <SecJurnal />
      <SecKasus />
      <SecErrorFaq />
    </DocPage>
  );
}
