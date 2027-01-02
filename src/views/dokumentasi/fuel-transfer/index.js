"use client";

import DocPage from "../DocPage";
import { SecRingkasan, SecPeran } from "./sec-ringkasan";
import { SecAlur } from "./sec-alur";
import { SecForm, SecEntry } from "./sec-form";
import { SecStok } from "./sec-stok";
import { SecKasus } from "./sec-kasus";
import { SecError, SecFaq } from "./sec-error-faq";

export default function DokumentasiFuelTransfer() {
  return (
    <DocPage slug="fuel-transfer">
      <SecRingkasan />
      <SecPeran />
      <SecAlur />
      <SecForm />
      <SecEntry />
      <SecStok />
      <SecKasus />
      <SecError />
      <SecFaq />
    </DocPage>
  );
}
