"use client";

import DocPage from "../DocPage";
import { SecRingkasan, SecPeran } from "./sec-ringkasan";
import { SecAlur } from "./sec-alur";
import { SecForm, SecEntry } from "./sec-form";
import { SecBaca } from "./sec-baca";
import { SecTelusur } from "./sec-telusur";
import { SecKasus } from "./sec-kasus";
import { SecError, SecFaq } from "./sec-error-faq";

export default function DokumentasiFuelStok() {
  return (
    <DocPage slug="fuel-stok">
      <SecRingkasan />
      <SecPeran />
      <SecAlur />
      <SecForm />
      <SecEntry />
      <SecBaca />
      <SecTelusur />
      <SecKasus />
      <SecError />
      <SecFaq />
    </DocPage>
  );
}
