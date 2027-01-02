"use client";

import { Callout, DocSection, DocTable, P, SubTitle } from "../components";

export function SecPeriksa() {
  return (
    <DocSection id="periksa" number="5" title="Arti setiap pemeriksaan dan cara membereskannya">
      <SubTitle id="periksa-baca">5.1 Cara membaca daftarnya</SubTitle>
      <DocTable maxWidth={760}
        columns={[{ key: "warna", label: "Tampilan", width: 180 }, { key: "arti", label: "Artinya" }]}
        rows={[
          { warna: "**Merah**", arti: "Menghalangi. Bulan tidak bisa ditutup sebelum ini beres. Selalu tampil paling atas." },
          { warna: "**Kuning**, bertulisan (peringatan)", arti: "Tidak menghalangi. Bulan tetap bisa ditutup, tetapi sebaiknya dibereskan." },
          { warna: "**Hijau**", arti: "Sudah lulus." },
        ]} />
      <P>Baris merah dan kuning menyebut nomor dokumen atau kode tangki penyebabnya, paling banyak 20, lalu jumlah sisanya. Tombol [[Buka]] di kanan baris membawa Anda ke layar tempat memperbaikinya. Setelah diperbaiki, kembali ke Tutup Bulan Solar. Pemeriksaannya dihitung ulang.</P>

      <SubTitle id="periksa-selalu">5.2 Pemeriksaan yang selalu ada</SubTitle>
      <P>Enam baris ini menghalangi penutupan bila belum lulus.</P>
      <DocTable
        columns={[{ key: "cek", label: "Tulisan di layar", width: 230 }, { key: "arti", label: "Belum lulus bila" }, { key: "cara", label: "Cara membereskan" }]}
        rows={[
          { cek: "**Bulan operasional sudah selesai**", arti: "Hari operasional terakhir bulan itu belum berakhir.", cara: "Tunggu sampai tanggal 1 bulan berikutnya pukul 07.00 WITA." },
          { cek: "**Semua tangki punya saldo awal**", arti: "Ada tangki aktif yang belum diberi saldo awal, atau saldo awalnya bertanggal setelah bulan yang akan ditutup.", cara: "Isi saldo awalnya di [Stok Solar](doc:fuel-stok), tab Saldo Awal, bertanggal paling lambat hari terakhir bulan itu. Tangki yang masih kosong diisi 0. Tangki yang tidak dipakai bisa dinonaktifkan di [Master Fuel](doc:fuel-master)." },
          { cek: "**Semua penerimaan sudah diverifikasi**", arti: "Ada penerimaan berstatus Draft atau Menunggu verifikasi, termasuk yang tertinggal dari bulan-bulan sebelumnya.", cara: "Buka [Penerimaan](doc:fuel-penerimaan). Yang masih Draft diajukan dulu, lalu diverifikasi atau ditolak oleh petugas lain. Penerimaan yang ditolak tidak menghalangi." },
          { cek: "**Opname … disetujui untuk semua tangki**", arti: "Ada tangki yang opname hari terakhirnya belum disetujui. Tangki aktif yang isinya 0 tetap harus diopname.", cara: "Isi [sonding](doc:fuel-sonding) hari terakhir bulan itu, lalu ajukan dan setujui [opname](doc:fuel-opname) dengan tanggal yang sama." },
          { cek: "**Solar Keluar lengkap (unit, bisnis dan kategori unit, pekerjaan)**", arti: "Ada Solar Keluar yang datanya kosong. Layar menyebut nomor transaksi dan bagian yang kurang.", cara: "Bila yang kurang **unit** atau **pekerjaan**, ubah transaksinya di [Solar Keluar](doc:fuel-solar-keluar). Bila yang kurang **bisnis unit** atau **kategori unit**, minta admin melengkapinya di master Equipment." },
          { cek: "**Dokumen cocok dengan kartu stok**", arti: "Jumlah liter di dokumen berbeda dengan kartu stok tangki. Layar menyebut tangki dan bedanya.", cara: "Bandingkan kartu stok tangki itu di [Stok Solar](doc:fuel-stok) dengan daftar penerimaannya. Penyebab yang paling mungkin: penerimaan diverifikasi sebelum tangkinya punya saldo awal, jadi tidak masuk kartu stok. Batalkan verifikasinya, lalu verifikasi ulang. Bila bukan itu, hubungi admin sistem." },
        ]} />

      <SubTitle id="periksa-tertentu">5.3 Pemeriksaan yang muncul pada keadaan tertentu</SubTitle>
      <P>Baris ini juga menghalangi, tetapi hanya tampil bila keadaannya berlaku.</P>
      <DocTable
        columns={[{ key: "cek", label: "Tulisan di layar", width: 230 }, { key: "kapan", label: "Muncul bila" }, { key: "cara", label: "Cara membereskan" }]}
        rows={[
          { cek: "**Bulan sebelumnya sudah ditutup**", kapan: "Cabang ini sudah pernah menutup bulan yang lebih lama, atau bulan sebelumnya sudah ikut dijurnal.", cara: "Tutup bulan yang disebut dulu. Bulan harus ditutup berurutan, tidak boleh melompat." },
          { cek: "**Cabang punya bisnis pemilik solar**", kapan: "Bulan itu ikut dijurnal.", cara: "Isi [[PT pemilik solar]] di [Master Fuel](doc:fuel-master), tab Cabang." },
          { cek: "**Semua penerimaan ikut dijurnal**", kapan: "Bulan itu ikut dijurnal. Belum lulus bila ada penerimaan yang diverifikasi sebelum integrasi akuntansi dinyalakan.", cara: "Batalkan verifikasi penerimaan yang disebut, lalu verifikasi ulang supaya jurnalnya terbentuk." },
          { cek: "**Opname … disetujui (stok pembuka jurnal)**", kapan: "Bulan itu adalah bulan pertama yang ikut dijurnal. Tanggalnya hari terakhir bulan sebelumnya.", cara: "Setujui [opname](doc:fuel-opname) hari terakhir bulan sebelumnya untuk semua tangki yang disebut. Stok awal jurnal harus hasil ukur." },
        ]} />

      <SubTitle id="periksa-peringatan">5.4 Pemeriksaan yang hanya peringatan</SubTitle>
      <DocTable
        columns={[{ key: "cek", label: "Tulisan di layar", width: 230 }, { key: "arti", label: "Muncul kuning bila" }, { key: "cara", label: "Yang sebaiknya dilakukan" }]}
        rows={[
          { cek: "**Sonding harian lengkap**", arti: "Ada hari tanpa [Sonding Tutup](doc:fuel-sonding). Layar menyebut jumlah harinya per tangki, misalnya TK-01: 3 hari.", cara: "Isi sonding yang terlewat bila hasil ukurnya masih tercatat. Bila tidak ada, bulan tetap bisa ditutup, tetapi penyusutan solar pada hari itu tidak bisa ditelusuri." },
        ]} />
      <Callout type="tip" title="Kerjakan dengan urutan ini">
        Penerimaan dulu, lalu sonding hari terakhir, baru opname. Opname tidak bisa disetujui selama masih ada penerimaan tangki itu yang belum diverifikasi, dan liternya selalu diambil dari sonding.
      </Callout>
    </DocSection>
  );
}
