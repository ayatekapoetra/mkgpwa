"use client";

import { Bullets, Calc, CaseCard, DocSection } from "../components";

export function SecKasus() {
  return (
    <DocSection id="kasus" number="7" title="Contoh kasus" intro="Nama tangki, mitra, dan angka di bawah ini rekaan.">
      <CaseCard id="kasus-1" number="1" title="Mengisi tangki lapangan dari tangki utama" tags={["Antar tangki"]}
        situation="Tangki lapangan TK-02 tinggal 900 L. Petugas memompa 2.500 L dari tangki utama TK-01 pada pukul 14.30.">
        <Bullets items={["Jenis [[Antar tangki]], tangki asal TK-01, tangki tujuan TK-02, jumlah 2500.", "Stok TK-01 berkurang 2.500 L dan stok TK-02 menjadi 3.400 L."]} />
      </CaseCard>

      <CaseCard id="kasus-2" number="2" title="Meminjamkan solar ke mitra, lalu dikembalikan" tags={["Supply ke mitra", "Terima dari mitra"]}
        situation="Mitra meminjam 5.000 L tanggal 3 Februari dan mengembalikan 5.000 L tanggal 10 Februari.">
        <Bullets items={["Tanggal 3: Supply ke mitra 5.000 L. Stok tangki turun dan piutang mitra naik.", "Tanggal 10: Terima dari mitra 5.000 L. Stok tangki naik dan utang tercatat."]} />
        <Calc rows={[["Piutang", "5.000 L"], ["Utang", "5.000 L", { minus: true }], ["Neto", "0 L", { bold: true }]]} />
      </CaseCard>

      <CaseCard id="kasus-3" number="3" title="Salah memilih jenis transfer" tags={["Hapus lalu buat ulang"]}
        situation="Solar 1.000 L dipinjamkan ke mitra, tetapi tercatat sebagai Antar tangki ke TK-03.">
        <Bullets items={["Buka transfernya, klik [[Hapus]], dan isi alasan. Stok TK-03 dan tangki asal kembali seperti semula.", "Buat transfer baru dengan jenis Supply ke mitra dan tanggal yang sama."]} />
      </CaseCard>

      <CaseCard id="kasus-4" number="4" title="Memindahkan solar dini hari" tags={["Hari operasional"]}
        situation="Solar dipindahkan pukul 03.00 tanggal 6 Februari, sebelum pergantian shift.">
        <Bullets items={["Isi tanggal 6 Februari dan jam 03:00. Sistem menghitungnya ke hari operasional 5 Februari karena hari operasional berganti pukul 07.00.", "Bila jam dikosongkan, transfer dihitung ke hari operasional 6 Februari, sehingga sonding kedua hari itu terlihat selisih."]} />
      </CaseCard>
    </DocSection>
  );
}
