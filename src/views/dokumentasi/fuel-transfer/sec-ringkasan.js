"use client";

import Diagram from "../Diagram";
import { Bullets, Callout, DocSection, DocTable, P, SubTitle, Ui } from "../components";
import { DIAGRAMS } from "./data";

export function SecRingkasan() {
  return (
    <DocSection id="ringkasan" number="1" title="Apa itu Transfer Solar"
      intro="Transfer mencatat solar yang berpindah tanpa dibeli dan tanpa diisikan ke unit: pindah antar tangki, dipinjamkan ke mitra, atau dipinjam dari mitra.">
      <SubTitle id="ringkasan-jenis">1.1 Tiga jenis transfer</SubTitle>
      <P>Jenis dipilih paling dulu karena menentukan isian lain dan stok mana yang berubah.</P>
      <Diagram data={DIAGRAMS.jenis} />

      <SubTitle id="ringkasan-bukan">1.2 Yang bukan transfer</SubTitle>
      <Bullets items={[
        "Solar datang dari supplier dicatat di [Penerimaan](doc:fuel-penerimaan).",
        "Solar diisikan ke unit dicatat di [Solar Keluar](doc:fuel-solar-keluar).",
        "Stok sistem berbeda dengan isi tangki diperbaiki lewat [Opname Solar](doc:fuel-opname), bukan dengan transfer buatan.",
      ]} />
    </DocSection>
  );
}

export function SecPeran() {
  return (
    <DocSection id="peran" number="2" title="Siapa melakukan apa">
      <DocTable
        columns={[{ key: "siapa", label: "Siapa", width: 220 }, { key: "tugas", label: "Yang dilakukan" }, { key: "izin", label: "Hak akses menu Transfer", width: 220 }]}
        rows={[
          { siapa: <b>Petugas tangki</b>, tugas: "Memindahkan solar, lalu mencatat jenis, tangki, dan liternya.", izin: "Lihat dan Tambah" },
          { siapa: <b>Admin fuel</b>, tugas: "Memperbaiki atau menghapus transfer yang salah, selalu dengan alasan.", izin: "Ubah dan Hapus" },
          { siapa: <b>Pengawas</b>, tugas: "Memantau transfer lintas cabang serta utang dan piutang ke mitra.", izin: "Lihat" },
        ]} />
      <Callout type="warning" title="Transfer tidak memakai persetujuan">
        Begitu <Ui>Simpan</Ui> berhasil, stok langsung berubah. Periksa jenis, tangki, dan liternya sebelum menyimpan.
      </Callout>
    </DocSection>
  );
}
