"use client";

import { Box, Grid, Paper, Typography } from "@mui/material";

import { Bullets, Callout, DocSection, DocTable, FlowRow, P, StatusBox, SubTitle, Ui } from "../components";

function OutcomeCard({ title, items }) {
  return (
    <Paper variant="outlined" sx={{ p: 2, height: "100%" }}>
      <Typography variant="subtitle1" fontWeight={700} sx={{ mb: 1 }}>{title}</Typography>
      <Bullets ordered items={items} />
    </Paper>
  );
}

export default function SecAlur() {
  return (
    <DocSection id="alur" number="3" title="Alur bisnis"
      intro="Setiap invoice melewati status yang sama, apa pun jenisnya. Yang berbeda hanya apa yang terjadi setelah invoice disetujui.">

      <SubTitle id="alur-status">3.1 Status invoice</SubTitle>
      <Paper variant="outlined" sx={{ p: { xs: 2, md: 3 }, mb: 2.5, maxWidth: 1000, overflowX: "auto" }}>
        <Typography variant="overline" color="text.secondary">Jalur normal</Typography>
        <FlowRow nodes={[
          { label: "Draft", sub: "dibuat pembuat", color: "default" },
          { label: "Menunggu Persetujuan", sub: "status DIAJUKAN", color: "warning", arrow: "Ajukan" },
          { label: "Disetujui", sub: "siap dibayar", color: "success", arrow: "Setujui" },
          { label: "Dibayar", sub: "di Orders Payments", color: "primary", arrow: "Kasir bayar" },
        ]} />
        <Typography variant="overline" color="text.secondary" display="block" sx={{ mt: 3 }}>Jalur lain</Typography>
        <DocTable dense maxWidth={940}
          columns={[
            { key: "dari", label: "Dari", width: 190 },
            { key: "aksi", label: "Aksi", width: 190 },
            { key: "ke", label: "Menjadi", width: 170 },
            { key: "ket", label: "Keterangan" },
          ]}
          rows={[
            { dari: <StatusBox label="Menunggu Persetujuan" color="warning" />, aksi: <Ui>Kembalikan</Ui>, ke: <StatusBox label="Draft" />, ket: "Ada yang perlu diperbaiki. Alasan wajib diisi (minimal 10 karakter). Pembuat memperbaiki lalu mengajukan lagi." },
            { dari: <StatusBox label="Menunggu Persetujuan" color="warning" />, aksi: <Ui>Tolak</Ui>, ke: <StatusBox label="Ditolak" color="error" />, ket: "Invoice tidak sah atau dobel. Final, tidak bisa dihidupkan lagi. Alasan wajib (minimal 10 karakter)." },
            { dari: <StatusBox label="Draft" />, aksi: <Ui>Batalkan</Ui>, ke: <StatusBox label="Dibatalkan" color="error" />, ket: "Draf tidak jadi dipakai. Butuh hak Hapus. Alasan wajib (minimal 10 karakter)." },
            { dari: <StatusBox label="Disetujui" color="success" />, aksi: <Ui>Batalkan</Ui>, ke: <StatusBox label="Dibatalkan" color="error" />, ket: "Hanya bila faktur belum dibayar. Butuh hak Validasi. Alasan wajib (minimal 10 karakter). Faktur dan jurnal ikut dikembalikan (lihat 3.3)." },
          ]}
        />
      </Paper>
      <Callout type="info">
        Invoice yang berstatus Ditolak atau Dibatalkan tidak dihitung saat memeriksa nomor invoice ganda.
        Jadi nomor invoice yang sama boleh dipakai lagi untuk invoice pengganti.
      </Callout>

      <SubTitle id="alur-setuju">3.2 Apa yang terjadi saat invoice disetujui</SubTitle>
      <Grid container spacing={2} sx={{ mb: 2.5, maxWidth: 1000 }}>
        <Grid item xs={12} md={6}>
          <OutcomeCard title="Purchase Order" items={[
            <>Faktur PO yang sudah ada dilengkapi: <b>kode faktur</b> berisi no invoice pemasok, <b>tanggal faktur</b> = tanggal invoice, <b>jatuh tempo</b> dihitung ulang dari tanggal invoice + TOP.</>,
            <>Jadwal termin faktur kredit ikut menyesuaikan jatuh tempo baru. Faktur tunai tidak diubah.</>,
            <>Lampiran tertaut ke faktur, jadi bisa dilihat dari <Ui>Faktur Pembelian</Ui>.</>,
            <><b>PO cara lama:</b> data dikirim ke mkgkeu untuk memperbarui buku bantu hutang (no invoice dan jatuh tempo). <b>Tidak ada jurnal baru</b>, karena hutangnya sudah dijurnal saat PO di-close.</>,
            <><b>PO cara baru (utang saat DO):</b> mkgkeu membuat jurnal hutang pemasok berstatus Disetujui, lalu di-post akuntan: Utang Belum Ditagih yang terbentuk saat DO dipindah ke akun hutang kategori pemasok, ditambah PPN dan selisih harga. Uang muka (DP) yang sudah dibayar dipotong. Nilai faktur PO disesuaikan menjadi nilai tagihan.</>,
            <>Faktur PO terkunci: tidak bisa diubah, di-rollback, atau di-void sebelum Invoice Masukan dibatalkan. Koreksi Faktur tetap bisa.</>,
          ]} />
        </Grid>
        <Grid item xs={12} md={6}>
          <OutcomeCard title="Pengajuan Dana (pemasok)" items={[
            <>Faktur PD yang dibuat saat Verify diperbarui: <b>kode faktur</b> berisi no invoice pemasok, nilai dan item mengikuti invoice, <b>jatuh tempo</b> = tanggal invoice + TOP.</>,
            <>Nilai yang harus dibayar = <b>netto</b> (total tagihan dikurangi PPh). Termin faktur disesuaikan menjadi satu termin sebesar netto.</>,
            <>Data dikirim ke mkgkeu dan menjadi jurnal hutang pemasok berstatus Disetujui (beban per baris, PPN, PPh, akun hutang). Akuntan mem-post jurnal itu.</>,
            <>Faktur baru bisa dibayar kasir di <Ui>Orders Payments</Ui> (penerima pemasok). Sebelum invoice disetujui, faktur PD kredit tidak bisa dibayar.</>,
          ]} />
        </Grid>
        <Grid item xs={12} md={6}>
          <OutcomeCard title="Sewa / Hutang Lain-lain (mitra)" items={[
            <>Faktur pembelian baru dibuat dengan kode berpola <code>YYMMDD MTR nnnn nnnnn</code>, contoh <code>261218MTR000700001</code>.</>,
            <>Nilai yang harus dibayar = <b>netto</b> (total tagihan dikurangi PPh yang dipotong).</>,
            <>Jadwal termin dibuat satu kali dengan jatuh tempo sesuai invoice.</>,
            <>Data dikirim ke mkgkeu dan menjadi jurnal hutang berstatus Disetujui. Akuntan mem-post jurnal itu di mkgkeu.</>,
            <>Faktur muncul di <Ui>Orders Payments</Ui> saat kasir memilih penerima <b>Mitra</b>.</>,
          ]} />
        </Grid>
      </Grid>

      <SubTitle id="alur-batal">3.3 Membatalkan invoice yang sudah disetujui</SubTitle>
      <P>Pembatalan hanya bisa dilakukan selama faktur belum dibayar. Kalau sudah ada pembayaran (masih pending maupun sudah posted), batalkan dulu pembayarannya di Orders Payments.</P>
      <DocTable
        columns={[{ key: "jenis", label: "Jenis", width: 200 }, { key: "efek", label: "Yang terjadi saat dibatalkan" }]}
        rows={[
          { jenis: "Purchase Order", efek: "Kode faktur, tanggal, jatuh tempo, dan termin dikembalikan ke nilai sebelum invoice disetujui. mkgkeu menerima data lama itu lagi. Faktur PO tidak terkunci lagi. Pada PO cara baru, jurnal hutang pemasok dibalik dan penyesuaian nilai faktur dikembalikan; barangnya kembali tercatat sebagai Utang Belum Ditagih." },
          { jenis: "Pengajuan Dana", efek: "Nilai, item, termin, dan jatuh tempo faktur PD dikembalikan ke nilai PD semula. Faktur kembali menunggu invoice (tidak bisa dibayar). Di mkgkeu jurnal hutang pemasok ditolak (belum di-post) atau dibalik (sudah di-post). Setelah itu buat Invoice Masukan baru untuk PD yang sama." },
          { jenis: "Mitra", efek: "Faktur dinonaktifkan dan termin dibatalkan. Di mkgkeu: jurnal yang belum di-post ditolak; jurnal yang sudah di-post dibalik (jurnal balik), dan catatan PPh dipotong ikut dibalik." },
        ]}
      />

      <SubTitle id="alur-ujung">3.4 Gambaran ujung ke ujung</SubTitle>
      <Box sx={{ maxWidth: 1000, mb: 2 }}>
        <DocTable dense
          columns={[{ key: "no", label: "#", width: 40 }, { key: "tahap", label: "Tahap", width: 220 }, { key: "po", label: "Purchase Order" }, { key: "mitra", label: "Mitra" }]}
          rows={[
            { no: 1, tahap: "Sebelum invoice datang", po: "PO dibuat dan di-close; faktur PO terbentuk. Cara lama: jurnal hutang terbentuk saat close. Cara baru: jurnal terbentuk saat DO (Persediaan Dalam Perjalanan / Utang Belum Ditagih).", mitra: "Unit mitra bekerja; timesheet tercatat. Belum ada hutang di sistem." },
            { no: 2, tahap: "Invoice diterima", po: "Finance mencari PO, mencocokkan item, mengisi no invoice pemasok.", mitra: "Finance mengisi invoice: unit, jam/ritase, harga, pajak." },
            { no: 3, tahap: "Pemeriksaan", po: "Penyetuju mencocokkan dengan dokumen fisik, lalu Setujui.", mitra: "Penyetuju mencocokkan dengan timesheet, lalu Setujui." },
            { no: 4, tahap: "Akuntansi", po: "Cara lama: buku bantu hutang diperbarui (no invoice, jatuh tempo). Cara baru: jurnal Utang Belum Ditagih → hutang pemasok dibuat (Disetujui), lalu di-post akuntan.", mitra: "Jurnal hutang dibuat, lalu di-post akuntan." },
            { no: 5, tahap: "Pembayaran", po: "Kasir membayar faktur PO seperti biasa (penerima pemasok).", mitra: "Kasir membayar faktur mitra (penerima Mitra, rekening mitra)." },
            { no: 6, tahap: "Faktur pajak", po: "Akuntan mencatat penerimaan faktur pajak di mkgkeu.", mitra: "Sama. Bila no faktur pajak belum ada saat disetujui, PPN dicatat sementara di PPN Masukan - Pending." },
          ]}
        />
      </Box>
    </DocSection>
  );
}
