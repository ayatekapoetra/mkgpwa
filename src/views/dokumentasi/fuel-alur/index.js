"use client";

import DocPage from "../DocPage";
import { SecRingkasan, SecPeran } from "./sec-ringkasan";
import { SecPersiapan, SecHarian, SecBulanan } from "./sec-rutin";
import { SecStok, SecStatus, SecIstilah } from "./sec-dasar";
import { SecError, SecFaq } from "./sec-error-faq";

export default function DokumentasiFuelAlur() {
  return (
    <DocPage slug="fuel-alur">
      <SecRingkasan />
      <SecPeran />
      <SecPersiapan />
      <SecHarian />
      <SecBulanan />
      <SecStok />
      <SecStatus />
      <SecIstilah />
      <SecError />
      <SecFaq />
    </DocPage>
  );
}
