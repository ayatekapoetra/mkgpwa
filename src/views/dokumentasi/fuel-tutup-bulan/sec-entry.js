"use client";

import { StockWalk } from "../visuals";
import { Callout, DocSection, DocTable, P, Steps, SubTitle } from "../components";

export function SecEntry() {
  return (
    <DocSection id="entry" number="6" title="Langkah menutup bulan" intro="Contoh: menutup Februari 2027 untuk satu cabang, dikerjakan mulai 1 Maret pukul 07.00 WITA.">
      <Steps steps={[
        { title: "Pastikan cabangnya benar", body: "Daftar bulan mengikuti cabang yang sedang dibuka. Ganti di tab [[Cabang]] bila salah." },
        { title: "Klik Periksa pada baris Februari 2027", body: "Baca baris merah dari atas ke bawah. Perbaiki satu per satu lewat tombol [[Buka]] di kanannya." },
        { title: "Isi sonding 28 Februari, lalu ajukan opname 28 Februari", body: "Semua tangki aktif harus ikut. Minta penyetuju menyetujui opnamenya." },
        { title: "Cocokkan Ringkasan liter", body: "Stok akhir bulan harus sama dengan hasil sonding hari terakhir, karena opname sudah menyamakannya. Bandingkan juga penerimaan dan solar keluar dengan catatan lapangan." },
        { title: "Klik Tutup Bulan, lalu konfirmasi", body: "Tombolnya menyala setelah tertulis **Siap ditutup**. Setelah berhasil, status menjadi Ditutup dan nama Anda tercatat." },
        { title: "Periksa status kirimannya", body: "Bila bulan itu ikut dijurnal, tunggu sampai tertulis **Terkirim ke mkgkeu**, lalu beri tahu akuntan." },
      ]} />
      <Callout type="tip" title="Menambah tangki baru di awal bulan">
        Tutup bulan lama dulu sebelum menambah tangki baru. Tangki baru yang saldo awalnya bertanggal Maret ikut diperiksa saat Februari ditutup, dan membuat Februari tidak bisa ditutup.
      </Callout>
    </DocSection>
  );
}

const TANGKI = [
  { t: "TK-01", awal: "20.000,00", terima: "48.000,00", trf: "-15.000,00", mitra: "2.000,00", keluar: "39.500,00", opname: "-100,00", akhir: <b>15.400,00</b> },
  { t: "TK-02", awal: "4.000,00", terima: "0,00", trf: "12.000,00", mitra: "0,00", keluar: "12.000,00", opname: "-50,00", akhir: <b>3.950,00</b> },
];

export function SecLiter() {
  return (
    <DocSection id="liter" number="7" title="Membaca ringkasan liter">
      <SubTitle id="liter-ringkasan">7.1 Ringkasan liter satu cabang</SubTitle>
      <StockWalk title="Contoh ringkasan Februari 2027 satu cabang"
        desc="Stok awal bulan 24.000 liter, penerimaan menambah 48.000, transfer antar cabang mengurangi 3.000, pinjam dari mitra menambah 2.000, solar keluar mengurangi 51.500, dan selisih opname mengurangi 150. Stok akhir bulan 19.350 liter."
        start={{ label: "Stok awal bulan", value: 24000 }}
        steps={[{ label: "Penerimaan", value: 48000 }, { label: "Transfer antar cabang", value: -3000 }, { label: "Pinjam dari mitra", value: 2000 }, { label: "Solar keluar", value: -51500 }, { label: "Selisih opname", value: -150 }]}
        end={{ label: "Stok akhir bulan" }} />
      <DocTable
        columns={[{ key: "baris", label: "Baris di layar", width: 260 }, { key: "arti", label: "Artinya" }]}
        rows={[
          { baris: "Stok awal bulan", arti: "Stok saat hari operasional terakhir bulan sebelumnya berakhir." },
          { baris: "Penerimaan", arti: "Liter dari penerimaan yang sudah diverifikasi." },
          { baris: "Transfer antar cabang", arti: "Transfer masuk dikurangi transfer keluar. Transfer antar tangki di cabang yang sama saling menghapus, jadi yang tersisa hanya dengan cabang lain." },
          { baris: "Pinjam dari mitra", arti: "Liter dari transfer jenis Terima dari mitra." },
          { baris: "Solar keluar", arti: "Semua solar yang diisikan ke unit, ditulis minus." },
          { baris: "Dipinjamkan ke mitra", arti: "Liter dari transfer jenis Supply ke mitra, ditulis minus." },
          { baris: "Selisih opname dan saldo awal tangki", arti: "Koreksi dari opname yang disetujui, ditambah saldo awal tangki yang mulai dipakai di tengah bulan." },
          { baris: "Stok akhir bulan", arti: "Hasil akhirnya. Angka ini menjadi stok awal bulan berikutnya." },
        ]} />
      <P>Baris yang isinya nol disembunyikan, kecuali stok awal dan stok akhir. Setelah bulan ditutup, angkanya adalah angka saat penutupan.</P>

      <SubTitle id="liter-tangki">7.2 Liter per tangki</SubTitle>
      <P>Contoh yang sama, dirinci per tangki. Dari TK-01, 12.000 L dipindahkan ke TK-02 dan 3.000 L ke cabang lain. Jumlah kolom Transfer menjadi -3.000 L, sama dengan di ringkasan.</P>
      <DocTable dense stack={false}
        columns={[
          { key: "t", label: "Tangki" }, { key: "awal", label: "Awal", align: "right", mono: true }, { key: "terima", label: "Terima", align: "right", mono: true }, { key: "trf", label: "Transfer", align: "right", mono: true },
          { key: "mitra", label: "Mitra", align: "right", mono: true }, { key: "keluar", label: "Keluar", align: "right", mono: true }, { key: "opname", label: "Opname", align: "right", mono: true }, { key: "akhir", label: "Akhir", align: "right", mono: true },
        ]}
        rows={TANGKI} />
      <P>Akhir = Awal + Terima + Transfer + Mitra - Keluar + Opname. Kolom Mitra adalah pinjam dari mitra dikurangi yang dipinjamkan. Angka akhir berwarna merah berarti minus, dan perlu ditelusuri sebelum bulan ditutup.</P>
      <Callout type="info" title="Tangki yang pindah cabang di tengah bulan">
        Isi tangki itu tampil sebagai transfer keluar di cabang lama dan transfer masuk di cabang baru, pada hari tangkinya pindah.
      </Callout>
    </DocSection>
  );
}
