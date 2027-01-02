"use client";

import Diagram from "../Diagram";
import { Bullets, Callout, DocSection, DocTable, P, SubTitle } from "../components";
import { DIAGRAMS } from "./data";

export function SecAlur() {
  return (
    <DocSection id="alur" number="3" title="Alur dan aturan">
      <SubTitle id="alur-kerja">3.1 Dari cabang dibuat sampai dipakai</SubTitle>
      <Diagram data={DIAGRAMS.kerja} />
      <P>Bila Anda belum pernah memilih, sistem memakai cabang pertama menurut abjad dari daftar yang diizinkan untuk Anda.</P>

      <SubTitle id="alur-aturan">3.2 Yang tidak bisa diubah lagi</SubTitle>
      <DocTable
        columns={[{ key: "data", label: "Data", width: 200 }, { key: "kunci", label: "Terkunci sejak" }, { key: "jalan", label: "Bila terlanjur salah" }]}
        rows={[
          { data: <b>Awalan PO</b>, kunci: "Cabang punya PO pertama, termasuk PO Draft.", jalan: "Buat cabang baru dengan awalan yang benar, lalu nonaktifkan yang lama." },
          { data: <b>PT pemilik solar</b>, kunci: "Ada penerimaan cabang itu yang sudah dijurnal.", jalan: "Hubungi tim akunting. Jurnalnya perlu diselesaikan dulu." },
          { data: <b>Pindah cabang tangki</b>, kunci: "Setelah [[Pindahkan]] diklik.", jalan: "Pindahkan sekali lagi ke cabang semula. Tanggal efektifnya harus sesudah tanggal pindah yang salah." },
        ]} />

      <SubTitle id="alur-nonaktif">3.3 Cabang nonaktif atau izin dicabut</SubTitle>
      <Bullets items={[
        "Cabang itu hilang dari pilihan [[Cabang transaksi aktif]].",
        "Pengguna yang sedang memakainya otomatis berpindah ke cabang pertama yang masih diizinkan, **tanpa pemberitahuan**.",
        "Datanya tidak hilang. Cabang nonaktif masih bisa dipilih di [Laporan](doc:fuel-laporan).",
      ]} />
      <Callout type="tip" title="Beri tahu penggunanya">
        Sebelum menonaktifkan cabang atau mencabut izin, kabari orangnya supaya ia tidak mencatat transaksi di cabang yang salah.
      </Callout>
    </DocSection>
  );
}
