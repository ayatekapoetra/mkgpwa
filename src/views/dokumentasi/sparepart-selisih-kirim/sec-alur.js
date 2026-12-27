"use client";

import { Paper, Typography } from "@mui/material";

import { Bullets, Callout, DocSection, DocTable, FlowRow, P, StatusBox, SubTitle, Ui } from "../components";

export default function SecAlur() {
  return (
    <DocSection id="alur" number="3" title="Alur dan status"
      intro="Setiap dokumen Tutup Selisih Kirim melewati status yang sama. Jurnal baru dibuat saat dokumen disetujui.">

      <SubTitle id="alur-status">3.1 Status dokumen</SubTitle>
      <Paper variant="outlined" sx={{ p: { xs: 2, md: 3 }, mb: 2.5, maxWidth: 1000, overflowX: "auto" }}>
        <Typography variant="overline" color="text.secondary">Jalur normal</Typography>
        <FlowRow nodes={[
          { label: "Draft", sub: "dibuat gudang", color: "default" },
          { label: "Diajukan", sub: "berita acara wajib", color: "warning", arrow: "Ajukan" },
          { label: "Disetujui", sub: "jurnal dikirim ke mkgkeu", color: "success", arrow: "Setujui" },
        ]} />
        <Typography variant="overline" color="text.secondary" display="block" sx={{ mt: 3 }}>Jalur lain</Typography>
        <DocTable dense maxWidth={940}
          columns={[
            { key: "dari", label: "Dari", width: 170 },
            { key: "aksi", label: "Aksi", width: 130 },
            { key: "ke", label: "Menjadi", width: 170 },
            { key: "ket", label: "Keterangan" },
          ]}
          rows={[
            { dari: <StatusBox label="Diajukan" color="warning" />, aksi: <Ui>Tolak</Ui>, ke: <StatusBox label="Ditolak" color="error" />, ket: "Penyetuju tidak setuju (misalnya berita acara tidak meyakinkan atau disposisi salah). Alasan wajib (minimal 5 karakter). Final; qty yang ditahan dokumen ini dilepas lagi, sehingga bisa dibuat dokumen baru." },
            { dari: <StatusBox label="Draft" />, aksi: <Ui>Batalkan</Ui>, ke: <StatusBox label="Dibatalkan" />, ket: "Draft tidak jadi dipakai. Bisa dilakukan pengguna dengan hak tambah/ubah di menu ini. Alasan wajib (minimal 5 karakter)." },
            { dari: <StatusBox label="Diajukan" color="warning" />, aksi: <Ui>Batalkan</Ui>, ke: <StatusBox label="Dibatalkan" />, ket: "Pengajuan ditarik sebelum diputuskan, misalnya barang ternyata ditemukan. Alasan wajib." },
          ]}
        />
      </Paper>
      <Callout type="warning" title="Dokumen yang sudah Disetujui tidak bisa dibatalkan">
        Tidak ada tombol batal setelah disetujui, karena jurnal sudah dikirim ke akuntansi. Kalau ternyata barang yang sudah ditutup
        akhirnya datang, hubungi akuntan untuk koreksi jurnal (lihat pertanyaan umum di bagian 9).
      </Callout>

      <SubTitle id="alur-setuju">3.2 Apa yang terjadi saat disetujui</SubTitle>
      <Bullets ordered items={[
        <>Sisa qty setiap item <b>diperiksa ulang</b>. Kalau sejak diajukan ada penerimaan barang baru sehingga sisa tidak cukup, persetujuan ditolak sistem; batalkan dokumen dan buat ulang dengan qty yang benar.</>,
        <>Untuk item PO <b>Utang saat DO</b>: posisi barang dalam perjalanan per item PO dikurangi (dicatat sebagai mutasi tutup selisih), dan nilai DPP item dihitung ulang dari posisi itu.</>,
        <>Tahap <b>Surat jalan belum diterima</b>: surat jalan yang semua itemnya sudah diterima atau ditutup otomatis berstatus <b>receiving</b> (selesai).</>,
        <>Data dikirim ke mkgkeu untuk dijurnal: debit klaim/beban, kredit Persediaan Dalam Perjalanan (lihat bagian 6). Untuk PT yang tidak terhubung ke akuntansi (BTSI dan MGA) tidak ada jurnal; dokumen hanya menjadi catatan operasional.</>,
        <>Riwayat persetujuan tercatat di bagian <Ui>Riwayat</Ui> dokumen.</>,
      ]} />

      <SubTitle id="alur-tidak-berubah">3.3 Yang tidak berubah</SubTitle>
      <DocTable
        columns={[{ key: "hal", label: "Hal", width: 240 }, { key: "ket", label: "Keterangan" }]}
        rows={[
          { hal: "Qty DO dan surat jalan", ket: "Tetap seperti dokumen fisik. Penutupan hanya dicatat di dokumen Tutup Selisih Kirim, posisi per item PO, dan jurnal." },
          { hal: "Status DO", ket: "Tidak diubah. Yang otomatis selesai hanya surat jalan (tahap Surat jalan belum diterima)." },
          { hal: "Faktur dan pembayaran", ket: "Tidak diubah otomatis. Kalau pemasok menagih penuh padahal barang kurang, tagihan diselesaikan lewat Invoice Masukan dan akuntan (lihat kasus 2)." },
        ]}
      />

      <SubTitle id="alur-ujung">3.4 Gambaran ujung ke ujung</SubTitle>
      <DocTable dense
        columns={[{ key: "no", label: "#", width: 40 }, { key: "tahap", label: "Tahap", width: 220 }, { key: "ket", label: "Yang terjadi" }]}
        rows={[
          { no: 1, tahap: "DO dibuat", ket: "Pemasok menyerahkan barang. PO cara baru: Dr Persediaan Dalam Perjalanan / Cr Utang Belum Ditagih." },
          { no: 2, tahap: "Surat jalan & terima gudang", ket: "Barang dimuat ke surat jalan, lalu diterima gudang. Barang yang diterima keluar dari Persediaan Dalam Perjalanan menjadi persediaan." },
          { no: 3, tahap: "Selisih diketahui", ket: "Gudang/logistik memastikan sisa barang tidak akan datang dan membuat berita acara (dengan ekspedisi atau pemasok bila ada)." },
          { no: 4, tahap: "Tutup Selisih Kirim", ket: "Gudang membuat draft, melampirkan berita acara, mengajukan. Keuangan/akunting menyetujui." },
          { no: 5, tahap: "Jurnal", ket: "mkgkeu membuat jurnal Dr Piutang Pihak ke-3 / Beban Lain-lain, Cr Persediaan Dalam Perjalanan. Jurnal langsung ter-post atau menunggu di-post akuntan, sesuai pengaturan persetujuan integrasi di mkgkeu." },
          { no: 6, tahap: "Tindak lanjut klaim", ket: "Untuk disposisi klaim: keuangan menagih ekspedisi/pemasok. Saat uang ganti rugi diterima atau tagihan pemasok dipotong, akuntan menutup piutang 11023 dengan jurnal penerimaan atau potongan tersebut." },
        ]}
      />
      <P sx={{ mt: 1 }}>
        Status jurnal dapat dipantau di pemberitahuan status jurnal akuntansi. Jenis dokumennya tertulis <b>Tutup Selisih Kirim</b>.
      </P>
    </DocSection>
  );
}
