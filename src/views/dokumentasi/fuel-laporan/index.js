"use client";

import DocPage from "../DocPage";
import { SecRingkasan, SecPeran } from "./sec-ringkasan";
import { SecLayar } from "./sec-layar";
import { SecIsi } from "./sec-isi";
import { SecEntry } from "./sec-entry";
import { SecHitung } from "./sec-hitung";
import { SecKasus } from "./sec-kasus";
import { SecError, SecFaq } from "./sec-error-faq";

export default function DokumentasiFuelLaporan() {
  return (
    <DocPage slug="fuel-laporan">
      <SecRingkasan />
      <SecPeran />
      <SecLayar />
      <SecIsi />
      <SecEntry />
      <SecHitung />
      <SecKasus />
      <SecError />
      <SecFaq />
    </DocPage>
  );
}
