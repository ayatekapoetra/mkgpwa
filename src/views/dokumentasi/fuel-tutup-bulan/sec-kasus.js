"use client";

import { Bullets, Calc, CaseCard, DocSection, P } from "../components";

export function SecKasus() {
  return (
    <DocSection id="kasus" number="8" title="Contoh kasus" intro="Nama tangki, nomor, dan angka di bawah ini rekaan.">
      <CaseCard id="kasus-1" number="1" title="Menutup bulan yang datanya sudah lengkap" tags={["Tutup Bulan"]}
        situation="Tanggal 1 Maret pukul 08.00 semua penerimaan Februari sudah diverifikasi, sonding 28 Februari sudah diisi, dan opname TK-01 serta TK-02 sudah disetujui.">
        <Bullets items={["Klik [[Periksa]] di baris Februari 2027. Semua baris hijau dan tertulis **Siap ditutup**.", "Cocokkan ringkasan liter, klik [[Tutup Bulan]], lalu konfirmasi.", "Status menjadi Ditutup. Transaksi Februari tidak bisa diubah lagi."]} />
      </CaseCard>

      <CaseCard id="kasus-2" number="2" title="Ada penerimaan Draft yang terlupa" tags={["Semua penerimaan sudah diverifikasi"]}
        situation="Baris merah menyebut TR-2702-0007 (20-02-2027, DRAFT). Ternyata petugas membuat penerimaan itu dua kali.">
        <Bullets items={["Buka penerimaan itu lewat tombol [[Buka]], lalu klik [[Ajukan Verifikasi]].", "Petugas lain menolaknya dengan alasan, misalnya **dobel dengan TR-2702-0006**. Penerimaan yang ditolak tidak menambah stok dan tidak menghalangi tutup bulan.", "Kembali ke Tutup Bulan Solar. Barisnya sudah hijau."]} />
      </CaseCard>

      <CaseCard id="kasus-3" number="3" title="Tangki kosong membuat bulan tidak bisa ditutup" tags={["Opname"]}
        situation="TK-03 kosong sepanjang Februari, sehingga tidak disonding dan tidak diopname. Baris opname menyebut TK-03.">
        <Bullets items={["Isi sonding 28 Februari untuk TK-03 dengan angka 0, lalu ajukan opnamenya. Selisihnya 0 dan stok tidak berubah.", "Setelah opname disetujui, bulan bisa ditutup.", "Bila TK-03 memang tidak dipakai lagi, nonaktifkan di [Master Fuel](doc:fuel-master). Tangki nonaktif yang stoknya nol tidak diperiksa."]} />
      </CaseCard>

      <CaseCard id="kasus-4" number="4" title="Salah liter baru ketahuan setelah bulan ditutup" tags={["Buka Lagi", "Opname ulang"]}
        situation="SK-2702-0113 dari TK-01 tercatat 205 L, seharusnya 250 L. Februari sudah ditutup.">
        <Bullets ordered items={["Tanya akuntan apakah Proses HPP BBM Februari sudah dijalankan. Bila sudah, minta dibatalkan dulu.", "Penyetuju klik [[Buka Lagi]] dan mengisi alasan, lalu membatalkan opname TK-01 tanggal 28 Februari.", "Admin mengubah liter SK-2702-0113 menjadi 250, lalu mengajukan opname 28 Februari lagi. Penyetuju menyetujuinya.", "Admin menutup Februari lagi."]} />
        <P>Yang berubah adalah solar keluar dan selisih opname. Stok akhirnya tetap sama, karena mengikuti hasil sonding:</P>
        <Calc rows={[
          ["Stok sistem sebelum opname, sesudah koreksi (15.500 - 45)", "15.455 L"],
          ["Hasil sonding 28 Februari", "15.400 L"],
          ["Selisih opname (sebelumnya -100 L)", "-55 L", { minus: true }],
          ["Stok akhir TK-01", "15.400 L", { bold: true }],
        ]} />
      </CaseCard>

      <CaseCard id="kasus-5" number="5" title="Solar Keluar dini hari tanggal 1 ditolak" tags={["Hari operasional"]}
        situation="Solar diisikan ke unit pada 1 Maret pukul 03.00, tetapi baru dicatat siang harinya setelah Februari ditutup. Sistem menolak dan menyebut bulan 2027-02 sudah ditutup.">
        <Bullets items={["Ini bukan kesalahan sistem. Pukul 03.00 tanggal 1 Maret masih termasuk hari operasional 28 Februari.", "Jangan mengganti jamnya supaya bisa disimpan. Stok dan sonding kedua hari itu akan salah.", "Ikuti langkah koreksi di [bagian 3.3](doc:#alur-buka). Lain kali, pastikan catatan shift malam sudah masuk sebelum mengajukan opname."]} />
      </CaseCard>
    </DocSection>
  );
}
