"use client";

import Diagram from "../Diagram";
import { Callout, DocSection, DocTable, P, SubTitle } from "../components";
import { DIAGRAMS } from "./data";

export function SecAlur() {
  return (
    <DocSection id="alur" number="3" title="Urutan pengisian dan kapan perubahan berlaku">
      <SubTitle id="alur-urutan">3.1 Urutan mengisi data pertama kali</SubTitle>
      <P>Ikuti urutan ini saat fuel management baru dipakai atau saat membuka cabang baru. Supplier, transportir, alamat kirim, mitra, dan fuel rate dipakai bersama oleh semua cabang, jadi cabang kedua cukup mengisi jalur atas.</P>
      <Diagram data={DIAGRAMS.urutan} />

      <SubTitle id="alur-berlaku">3.2 Kapan perubahan mulai berlaku</SubTitle>
      <P>Mengubah data master tidak mengubah transaksi yang sudah tersimpan. Harga adalah contoh yang paling sering ditanyakan.</P>
      <Diagram data={DIAGRAMS.harga} />
      <DocTable
        columns={[{ key: "ubah", label: "Yang diubah", width: 240 }, { key: "baru", label: "Mulai berlaku" }, { key: "lama", label: "Data lama" }]}
        rows={[
          { ubah: "Tarif pajak, pembulatan, atau tempo supplier", baru: "PO yang dibuat sesudahnya.", lama: "PO tersimpan, termasuk Draft, tetap memakai tarif lama." },
          { ubah: "Harga Periode", baru: "PO yang dibuat sesudahnya dengan tanggal di dalam periode itu.", lama: "PO tersimpan tidak berubah." },
          { ubah: "Kapasitas, tera, atau tabel kalibrasi", baru: "Sonding dan penerimaan yang dihitung sesudahnya.", lama: "Liter yang sudah tersimpan tidak dihitung ulang." },
          { ubah: "Toleransi (% kapasitas)", baru: "Langsung, untuk semua cabang.", lama: "Status sonding hari-hari lama ikut dinilai ulang." },
          { ubah: "Toleransi penerimaan (%) dan Ongkos angkut solar", baru: "Penerimaan yang diverifikasi sesudahnya.", lama: "Penerimaan yang sudah diverifikasi tidak berubah." },
          { ubah: "Fuel Rate", baru: "Langsung, saat laporan dibuka.", lama: "Laporan periode lama ikut memakai standar yang baru." },
          { ubah: "Alamat Kirim", baru: "PO yang dibuat sesudahnya.", lama: "PO lama tetap mencetak alamat lama." },
        ]} />

      <SubTitle id="alur-nonaktif">3.3 Menonaktifkan data</SubTitle>
      <P>Klik ikon [[Nonaktifkan]] di kolom Aksi, lalu [[Ya, lanjutkan]]. Data itu tidak bisa dipakai lagi di transaksi baru, tetapi tetap tampil di transaksi lama. Untuk memakainya lagi, pilih filter Nonaktif, lalu klik [[Aktifkan]].</P>
      <Callout type="info" title="Mitra nonaktif masih terlihat di form Transfer">
        Kodenya tetap muncul sebagai tombol, tetapi transfernya ditolak saat disimpan.
      </Callout>
      <Callout type="warning" title="Sebelum menonaktifkan tangki">
        Sistem tidak memeriksa sisa isinya. Pastikan stoknya sudah 0 di [Stok Solar](doc:fuel-stok). Tangki nonaktif yang masih berisi solar akan menahan [Tutup Bulan](doc:fuel-tutup-bulan).
      </Callout>
    </DocSection>
  );
}
