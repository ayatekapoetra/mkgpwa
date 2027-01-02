"use client";

import Diagram from "../Diagram";
import { Bullets, Callout, DocSection, DocTable, P, SubTitle } from "../components";
import { DIAGRAMS } from "./data";

export function SecAlur() {
  return (
    <DocSection id="alur" number="3" title="Alur dan status">
      <SubTitle id="alur-orang">3.1 Siapa bergantian dengan siapa</SubTitle>
      <Diagram data={DIAGRAMS.orang} />

      <SubTitle id="alur-status">3.2 Arti status</SubTitle>
      <Diagram data={DIAGRAMS.status} />
      <DocTable
        columns={[{ key: "status", label: "Status", width: 210 }, { key: "stok", label: "Keadaan stok" }, { key: "bisa", label: "Yang masih bisa dilakukan" }]}
        rows={[
          { status: "**Menunggu persetujuan**", stok: "Belum berubah. Transaksi belum terkunci.", bisa: "Disetujui atau ditolak penyetuju. Dibatalkan pengajunya sendiri atau penyetuju." },
          { status: "**Disetujui**", stok: "Sudah sama dengan hasil sonding pada penutupan hari itu. Transaksi sampai hari itu terkunci.", bisa: "Dibatalkan penyetuju, selama syarat di bagian 3.5 terpenuhi." },
          { status: "**Ditolak**", stok: "Tidak berubah.", bisa: "Ajukan opname baru untuk tangki dan hari yang sama." },
          { status: "**Dibatalkan**", stok: "Penyesuaiannya ditarik kembali bila sebelumnya sudah disetujui.", bisa: "Ajukan opname baru untuk tangki dan hari yang sama." },
        ]} />
      <P>Satu tangki hanya boleh punya satu opname yang masih menunggu atau sudah disetujui untuk hari yang sama. Opname yang sudah diajukan tidak bisa diubah isinya.</P>

      <SubTitle id="alur-syarat">3.3 Syarat supaya bisa disetujui</SubTitle>
      <Bullets items={[
        "Yang menyetujui bukan pengajunya.",
        "Tidak ada penerimaan tangki itu sampai hari opname yang masih Draft atau Menunggu verifikasi.",
        "Tangki itu belum punya opname lain yang disetujui pada hari yang sama atau sesudahnya. Karena itu, setujui berurutan dari hari yang paling lama.",
        "Bulannya belum ditutup.",
        "Stock dan nilai sonding masih sama dengan yang tampil di layar penyetuju.",
      ]} />

      <SubTitle id="alur-ulang">3.4 Kenapa diminta memeriksa atau mengajukan ulang</SubTitle>
      <P>Sistem membaca ulang stock dan sonding pada setiap langkah, supaya yang disetujui selalu angka terbaru. Bila angkanya berubah, Anda diminta melihatnya lagi.</P>
      <DocTable
        columns={[{ key: "kapan", label: "Kapan", width: 190 }, { key: "ubah", label: "Yang berubah" }, { key: "lalu", label: "Yang dilakukan" }]}
        rows={[
          { kapan: "**Saat klik Ajukan**", ubah: "Nilai sonding salah satu tangki diubah orang lain setelah form Anda terbuka. Semua tangki di form itu belum diajukan.", lalu: "Angka di form dimuat ulang dan tangki yang siap tercentang lagi. Periksa, lalu klik [[Ajukan]] sekali lagi." },
          { kapan: "**Selama menunggu**", ubah: "Ada transaksi yang baru dicatat, atau sondingnya diubah.", lalu: "Tidak perlu mengajukan ulang. Rincian menampilkan angka terbaru dan kotak kuning berisi angka lama." },
          { kapan: "**Saat klik Setujui**", ubah: "Angkanya berubah setelah rincian dibuka. Opname belum disetujui.", lalu: "Layar menampilkan angka terbaru. Periksa selisihnya, lalu klik [[Setujui]] lagi." },
        ]} />

      <SubTitle id="alur-batal">3.5 Membatalkan opname yang sudah disetujui</SubTitle>
      <P>Pembatalan menarik kembali penyesuaian stok dan membuka kunci transaksi tangki itu. Hanya penyetuju yang bisa melakukannya, dengan dua syarat:</P>
      <Bullets items={[
        "Bulannya belum ditutup. Bila sudah, minta dibuka kembali di [Tutup Bulan Solar](doc:fuel-tutup-bulan).",
        "Tangki itu tidak punya opname lain yang disetujui sesudahnya. Batalkan dari yang paling baru.",
      ]} />
      <Callout type="info" title="Kartu stok tetap utuh">
        Baris opname tidak dihapus dari kartu stok. Sistem menambah baris koreksi yang membaliknya, lengkap dengan alasan pembatalan.
      </Callout>
    </DocSection>
  );
}
