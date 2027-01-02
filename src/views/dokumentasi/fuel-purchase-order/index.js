"use client";

import DocPage from "../DocPage";
import { SecRingkasan, SecPeran } from "./sec-ringkasan";
import { SecAlur } from "./sec-alur";
import { SecForm } from "./sec-form";
import { SecEntry } from "./sec-entry";
import { SecHitung } from "./sec-hitung";
import { SecKasus } from "./sec-kasus";
import { SecError, SecFaq } from "./sec-error-faq";

export default function DokumentasiFuelPurchaseOrder() {
  return (
    <DocPage slug="fuel-purchase-order">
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
