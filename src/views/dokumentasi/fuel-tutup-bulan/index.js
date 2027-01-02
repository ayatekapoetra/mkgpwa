"use client";

import DocPage from "../DocPage";
import { SecRingkasan, SecPeran } from "./sec-ringkasan";
import { SecAlur } from "./sec-alur";
import { SecLayar } from "./sec-layar";
import { SecPeriksa } from "./sec-periksa";
import { SecEntry, SecLiter } from "./sec-entry";
import { SecKasus } from "./sec-kasus";
import { SecError, SecFaq } from "./sec-error-faq";

export default function DokumentasiFuelTutupBulan() {
  return (
    <DocPage slug="fuel-tutup-bulan">
      <SecRingkasan />
      <SecPeran />
      <SecAlur />
      <SecLayar />
      <SecPeriksa />
      <SecEntry />
      <SecLiter />
      <SecKasus />
      <SecError />
      <SecFaq />
    </DocPage>
  );
}
