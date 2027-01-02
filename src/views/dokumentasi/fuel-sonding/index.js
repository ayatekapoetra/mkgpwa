"use client";

import DocPage from "../DocPage";
import { SecRingkasan, SecPeran } from "./sec-ringkasan";
import { SecAlur } from "./sec-alur";
import { SecForm } from "./sec-form";
import { SecEntry, SecHitung } from "./sec-hitung";
import { SecKasus } from "./sec-kasus";
import { SecError, SecFaq } from "./sec-error-faq";

export default function DokumentasiFuelSonding() {
  return (
    <DocPage slug="fuel-sonding">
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
