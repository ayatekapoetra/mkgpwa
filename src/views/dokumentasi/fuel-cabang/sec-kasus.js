"use client";

import { Bullets, Calc, CaseCard, DocSection } from "../components";

export function SecKasus() {
  return (
    <DocSection id="kasus" number="7" title="Contoh kasus" intro="Nama cabang, tangki, pengguna, dan angka di bawah ini rekaan.">
      <CaseCard id="kasus-1" number="1" title="Petugas baru tidak menemukan cabangnya" tags={["User cabang"]}
        situation="petugas01 sudah punya hak akses Solar Keluar, tetapi tab Cabang menampilkan pesan belum ada cabang yang diizinkan.">
        <Bullets ordered items={[
          "Admin fuel membuka [[Master]], tab [[Cabang]], dan klik [[User]] pada baris Utara.",
          "Centang petugas01, lalu klik [[Simpan]].",
          "petugas01 memuat ulang halaman. Cabang Utara terpilih sendiri karena hanya itu yang diizinkan untuknya.",
        ]} />
      </CaseCard>

      <CaseCard id="kasus-2" number="2" title="Solar Keluar tercatat di cabang yang salah" tags={["Cabang aktif"]}
        situation="Seorang admin memegang cabang Utara dan Selatan. Ia ingin mencatat pengisian di Selatan, tetapi cabang aktifnya masih Utara.">
        <Bullets items={[
          "Tandanya, tangki Selatan tidak muncul di pilihan tangki. Hentikan pengisian form, jangan memilih tangki lain.",
          "Ganti [[Cabang transaksi aktif]] menjadi Selatan, lalu buka lagi form Solar Keluar.",
          "Bila sudah terlanjur tersimpan, hapus atau perbaiki catatannya dari cabang Utara. Lihat panduan [Solar Keluar](doc:fuel-solar-keluar).",
        ]} />
      </CaseCard>

      <CaseCard id="kasus-3" number="3" title="Tangki dibawa ke site lain" tags={["Pindah cabang"]}
        situation="TK-02 berisi 6.000 L dan dibawa dari Utara ke Selatan. Mulai 10 Februari tangki itu dipakai petugas Selatan.">
        <Bullets items={[
          "Tanggal 8 Februari, admin mengisi Pindah cabang: TK-02, Selatan, tanggal efektif 10/02/2027, beserta alasannya.",
          "Tanggal 8 dan 9 Februari, petugas Utara masih mencatat seperti biasa. Pada hari operasional 9 Februari keluar 1.500 L.",
          "Mulai 10 Februari pukul 07.00, TK-02 muncul di form cabang Selatan dan hilang dari Utara.",
        ]} />
        <Calc rows={[["Isi TK-02 tanggal 8 Februari", "6.000 L"], ["Solar Keluar 9 Februari, cabang Utara", "1.500 L", { minus: true }], ["Stok yang dibawa ke Selatan", "4.500 L", { bold: true }]]} />
      </CaseCard>

      <CaseCard id="kasus-4" number="4" title="Ada catatan cabang lama yang tertinggal" tags={["Pindah cabang", "Transaksi mundur"]}
        situation="TK-02 sudah pindah ke Selatan mulai 10 Februari. Tanggal 11 Februari, petugas Utara baru menemukan kertas pengisian 200 L tanggal 9 Februari.">
        <Bullets items={[
          "Dari Utara, TK-02 sudah tidak ada di pilihan tangki. Dari Selatan, tanggal 9 Februari ditolak karena saat itu tangkinya masih milik Utara.",
          "Selisih 200 L akan terlihat saat [opname](doc:fuel-opname) berikutnya. Lampirkan kertasnya dan tulis penyebabnya di sana.",
          "Inilah alasan catatan cabang lama harus lengkap sebelum tanggal efektif.",
        ]} />
      </CaseCard>

      <CaseCard id="kasus-5" number="5" title="Awalan PO salah ketik" tags={["Form cabang"]}
        situation="Cabang Selatan tersimpan dengan awalan 9020, seharusnya 9002.">
        <Bullets items={[
          "Bila belum ada PO, klik [[Ubah]] dan perbaiki awalannya.",
          "Bila sudah ada PO, isian itu terkunci. Nomor PO yang sudah keluar tetap sah, jadi cara paling mudah adalah meneruskan awalan 9020.",
          "Bila awalannya harus 9002, buat cabang baru, pindahkan tangkinya, centang penggunanya, lalu nonaktifkan cabang yang lama.",
        ]} />
      </CaseCard>
    </DocSection>
  );
}
