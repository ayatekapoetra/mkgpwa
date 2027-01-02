"use client";

import DocPage from "../DocPage";
import { SecRingkasan, SecPeran } from "./sec-ringkasan";
import { SecAlur } from "./sec-alur";
import { SecForm, SecEntry } from "./sec-form";
import { SecHitung } from "./sec-hitung";
import { SecKasus } from "./sec-kasus";
import { SecError, SecFaq } from "./sec-error-faq";

export default function DokumentasiFuelPenerimaan() {
  return (
    <DocPage slug="fuel-penerimaan">
      <SecRingkasan />
      <SecPeran />
      <SecAlur />
      <SecForm />
      <SecEntry />
      <SecHitung />
      <SecKasus />
      <SecError />
      <SecFaq />
    </DocPage>
  );
}
