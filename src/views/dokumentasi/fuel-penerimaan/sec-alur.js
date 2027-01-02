"use client";

import Diagram from "../Diagram";
import { Bullets, Callout, DocSection, DocTable, P, SubTitle } from "../components";
import { DIAGRAMS } from "./data";

export function SecAlur() {
  return (
    <DocSection id="alur" number="3" title="Alur dan status">
      <SubTitle id="alur-orang">3.1 Dari truk datang sampai stok bertambah</SubTitle>
      <Diagram data={DIAGRAMS.alur} />

      <SubTitle id="alur-status">3.2 Arti status penerimaan</SubTitle>
      <Diagram data={DIAGRAMS.status} />
      <DocTable
        columns={[{ key: "status", label: "Status", width: 180 }, { key: "ubah", label: "Isian dan lampiran" }, { key: "stok", label: "Stok tangki", width: 190 }, { key: "lanjut", label: "Tindakan berikutnya" }]}
        rows={[
          { status: "**Draft**", ubah: "Bisa diubah", stok: "Belum bertambah", lanjut: "Petugas klik [[Ajukan Verifikasi]]" },
          { status: "**Menunggu verifikasi**", ubah: "Terkunci. Verifikator hanya bisa mengoreksi Penambahan dan keterangannya", stok: "Belum bertambah", lanjut: "Verifikator klik [[Verifikasi]] atau [[Tolak]]" },
          { status: "**Terverifikasi**", ubah: "Terkunci", stok: "Sudah bertambah pada tanggal terima", lanjut: "Unduh BAST. Bila ada yang salah, [[Batal Verifikasi]]" },
          { status: "**Ditolak**", ubah: "Bisa diubah", stok: "Tidak bertambah", lanjut: "Petugas klik [[Edit]], perbaiki, lalu ajukan lagi" },
        ]} />

      <SubTitle id="alur-salah">3.3 Memperbaiki data yang salah</SubTitle>
      <DocTable
        columns={[{ key: "kondisi", label: "Kondisi", width: 290 }, { key: "cara", label: "Yang dilakukan" }]}
        rows={[
          { kondisi: "Masih Draft atau Ditolak", cara: "Petugas klik [[Edit]], ubah isiannya, lalu ajukan." },
          { kondisi: "Menunggu verifikasi, hanya Penambahan yang salah", cara: "Verifikator mengubah Penambahan dan keterangannya di kotak verifikasi, lalu klik [[Verifikasi]]." },
          { kondisi: "Menunggu verifikasi, isian lain salah", cara: "Verifikator klik [[Tolak]] dengan alasan. Petugas memperbaiki lalu mengajukan lagi." },
          { kondisi: "Sudah Terverifikasi", cara: "Verifikator klik [[Batal Verifikasi]]. Statusnya kembali Menunggu verifikasi, jadi lanjutkan seperti dua baris sebelumnya." },
          { kondisi: "PO-nya yang salah", cara: "PO tidak bisa diganti. Ajukan bila masih Draft, minta verifikator menolaknya, lalu buat penerimaan baru dengan PO yang benar. Penerimaan lama dibiarkan berstatus Ditolak." },
        ]} />

      <SubTitle id="alur-batal">3.4 Syarat membatalkan verifikasi</SubTitle>
      <P>Batal Verifikasi mengeluarkan lagi liternya dari stok lewat baris koreksi di kartu stok, menghitung ulang status PO, dan mengembalikan penerimaan ke Menunggu verifikasi. Tombolnya hanya tampil untuk pemilik hak akses Setujui. Pembatalan ditolak bila salah satu syarat ini tidak terpenuhi:</P>
      <Bullets items={[
        "Penerimaannya belum masuk Invoice Masukan. Bila sudah, batalkan invoice itu dulu.",
        "Bulannya belum ditutup di [Tutup Bulan Solar](doc:fuel-tutup-bulan).",
        "Tangkinya belum [diopname](doc:fuel-opname) pada tanggal terima atau sesudahnya. Bila sudah, batalkan opname itu dulu.",
        "Sejak integrasi akuntansi dinyalakan, periode akuntansi tanggal terima di mkgkeu masih terbuka. Jurnal penerimaannya ikut dibalik.",
      ]} />

      <SubTitle id="alur-po">3.5 Status penerimaan PO dan Tutup PO</SubTitle>
      <P>Sistem menghitung status ini dari liter yang sudah **terverifikasi**. Statusnya tampil di kartu PO pada rincian penerimaan.</P>
      <DocTable
        columns={[{ key: "status", label: "Status PO", width: 190 }, { key: "kapan", label: "Kapan muncul" }, { key: "terima", label: "Masih bisa menerima solar?", width: 230 }]}
        rows={[
          { status: "**Belum diterima**", kapan: "Belum ada penerimaan yang terverifikasi.", terima: "Ya" },
          { status: "**Diterima sebagian**", kapan: "Liter terverifikasi masih di bawah qty PO.", terima: "Ya" },
          { status: "**Diterima penuh**", kapan: "Liter terverifikasi sama dengan atau lebih dari qty PO.", terima: "Ya, sampai PO ditutup" },
          { status: "**Ditutup**", kapan: "Verifikator klik [[Tutup PO (alasan)]].", terima: "Tidak, dan tidak bisa dibuka lagi" },
        ]} />
      <Callout type="warning" title="Sebelum menutup PO">
        <Bullets items={[
          "Verifikasi atau tolak semua penerimaan PO itu dulu. Setelah PO ditutup, draft tidak bisa diajukan dan penerimaan yang masih menunggu tidak bisa diverifikasi.",
          "PO yang sedang direvisi belum bisa ditutup. Tunggu revisinya disetujui atau ditolak.",
          "Setelah PO ditutup, penerimaan yang verifikasinya dibatalkan masih bisa diverifikasi lagi, tetapi jangan ditolak. Penerimaan yang ditolak tidak bisa diperbaiki karena PO-nya sudah tertutup.",
        ]} />
      </Callout>
    </DocSection>
  );
}
