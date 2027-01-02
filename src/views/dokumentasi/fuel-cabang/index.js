"use client";

import DocPage from "../DocPage";
import { SecRingkasan, SecPeran } from "./sec-ringkasan";
import { SecAlur } from "./sec-alur";
import { SecForm } from "./sec-form";
import { SecEntry } from "./sec-entry";
import { SecPengaruh } from "./sec-pengaruh";
import { SecKasus } from "./sec-kasus";
import { SecError, SecFaq } from "./sec-error-faq";

export default function DokumentasiFuelCabang() {
  return (
    <DocPage slug="fuel-cabang">
      <SecRingkasan />
      <SecPeran />
      <SecAlur />
      <SecForm />
      <SecEntry />
      <SecPengaruh />
      <SecKasus />
      <SecError />
      <SecFaq />
    </DocPage>
  );
}
