"use client";

import { Bullets, Calc, CaseCard, DocSection } from "../components";

export function SecKasus() {
  return (
    <DocSection id="kasus" number="7" title="Contoh kasus" intro="Nama tangki, unit, dan angka di bawah ini rekaan.">
      <CaseCard id="kasus-1" number="1" title="Opname akhir bulan untuk dua tangki" tags={["Tutup bulan"]}
        situation="Tanggal 1 Maret pukul 08.00 admin menyiapkan tutup bulan Februari. Sonding 28 Februari sudah diisi: TK-01 12.300 L dan TK-02 2.900 L. Stok sistem TK-01 12.360 L dan TK-02 3.200 L.">
        <Bullets items={["Klik [[+ Ajukan Opname]]. Harinya sudah 28/02/2027 dan kedua tangki tercentang.", "Selisih TK-01 −60 L masih dalam toleransi. Selisih TK-02 −300 L merah, jadi ditelusuri dulu. Semua transaksi ternyata sudah benar.", "Klik [[Ajukan 2 Tangki]]. Setelah penyetuju menyetujui keduanya, stok penutupan 28 Februari menjadi 12.300 L dan 2.900 L."]} />
      </CaseCard>

      <CaseCard id="kasus-2" number="2" title="Stok berubah saat opname masih menunggu" tags={["Nilai berubah"]}
        situation="Opname TK-01 diajukan dengan stock 12.520 L dan nilai sonding 12.300 L. Sebelum disetujui, petugas mencatat Solar Keluar 150 L yang tertinggal, bertanggal 28 Februari.">
        <Calc rows={[["Stock saat diajukan", "12.520 L"], ["Solar Keluar yang baru dicatat", "150 L", { minus: true }], ["Stock sekarang", "12.370 L"], ["Nilai sonding", "12.300 L"], ["Selisih yang disetujui", "−70 L", { bold: true }]]} />
        <Bullets items={["Rincian menampilkan kotak kuning: angkanya berubah sejak diajukan.", "Opname tidak perlu diajukan ulang. Penyetuju memeriksa selisih −70 L, lalu klik [[Setujui]]."]} />
      </CaseCard>

      <CaseCard id="kasus-3" number="3" title="Salah ketik sonding ketahuan saat diperiksa" tags={["Perbaiki di Sonding Tutup"]}
        situation="Penyetuju melihat selisih TK-01 −8.160 L. Nilai sondingnya 4.200 L karena petugas mengetik 28 cm, padahal di tongkat ukur 82 cm.">
        <Bullets items={["Admin membuka [Sonding Tutup](doc:fuel-sonding), klik [[Ubah]], mengisi 82, dan menulis alasannya. Nilainya menjadi 12.300 L.", "Opname yang menunggu langsung memakai angka baru. Selisihnya menjadi −60 L dan bisa disetujui.", "Ini hanya bisa dilakukan selama TK-01 belum punya transaksi pada 1 Maret. Karena itu, periksa selisihnya sebelum tangki dipakai lagi."]} />
      </CaseCard>

      <CaseCard id="kasus-4" number="4" title="Transaksi tertinggal setelah opname disetujui" tags={["Batalkan lalu ajukan lagi"]}
        situation="Opname TK-01 28 Februari sudah disetujui dengan selisih −220 L. Esoknya ditemukan Solar Keluar 200 L ke DT-101 tanggal 28 Februari yang belum dicatat. Bulannya belum ditutup.">
        <Bullets items={["Penyetuju membuka opnamenya, klik [[Batalkan]], dan menulis alasan. Stok kembali ke 12.520 L dan kuncinya terbuka.", "Petugas mencatat Solar Keluar 200 L bertanggal 28 Februari. Stok menjadi 12.320 L.", "Opname baru diajukan: nilai sonding 12.300 L, selisih −20 L. Orang lain menyetujuinya."]} />
      </CaseCard>

      <CaseCard id="kasus-5" number="5" title="Tidak bisa disetujui karena penerimaan belum diverifikasi" tags={["Penerimaan"]}
        situation="Opname TK-01 menunjukkan selisih +7.950 L. Saat klik Setujui, muncul pesan bahwa masih ada penerimaan yang belum diverifikasi.">
        <Bullets items={["Nomor penerimaannya tertulis di pesan. Solar itu sudah ada di tangki, tetapi belum menambah stok.", "Verifikasi penerimaan 8.000 L itu di [Penerimaan](doc:fuel-penerimaan). Selisih opname menjadi −50 L.", "Buka lagi opnamenya, periksa angka barunya, lalu klik [[Setujui]]."]} />
      </CaseCard>
    </DocSection>
  );
}
