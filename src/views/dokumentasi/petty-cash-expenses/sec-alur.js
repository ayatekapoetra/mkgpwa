"use client";

import { Paper, Typography } from "@mui/material";

import { Callout, DocSection, DocTable, FlowRow, P, StatusBox, SubTitle, Ui } from "../components";

export default function SecAlur() {
  return (
    <DocSection id="alur" number="3" title="Alur dan status"
      intro="Dokumen hanya punya tiga status di mkgapp. Persetujuan dan posting jurnal terjadi di mkgkeu dan dipantau lewat bagian Status di akuntansi.">

      <SubTitle id="alur-status">3.1 Status dokumen</SubTitle>
      <Paper variant="outlined" sx={{ p: { xs: 2, md: 3 }, mb: 2.5, maxWidth: 1000, overflowX: "auto" }}>
        <Typography variant="overline" color="text.secondary">Jalur normal</Typography>
        <FlowRow nodes={[
          { label: "Draft", sub: "dicatat kasir", color: "default" },
          { label: "Diajukan", sub: "kas berkurang, jurnal dikirim", color: "primary", arrow: "Ajukan" },
          { label: "Posted di mkgkeu", sub: "oleh akuntan", color: "success", arrow: "Akuntan post" },
        ]} />
        <Typography variant="overline" color="text.secondary" display="block" sx={{ mt: 3 }}>Jalur lain</Typography>
        <DocTable dense maxWidth={940}
          columns={[
            { key: "dari", label: "Dari", width: 150 },
            { key: "aksi", label: "Aksi", width: 130 },
            { key: "ke", label: "Menjadi", width: 160 },
            { key: "ket", label: "Keterangan" },
          ]}
          rows={[
            { dari: <StatusBox label="Draft" />, aksi: <Ui>Hapus Draf</Ui>, ke: <StatusBox label="Dibatalkan" color="error" />, ket: "Draf tidak jadi dipakai. Tidak ada efek ke kas maupun akuntansi. Butuh hak Tambah atau Hapus." },
            { dari: <StatusBox label="Diajukan" color="primary" />, aksi: <Ui>Batalkan</Ui>, ke: <StatusBox label="Dibatalkan" color="error" />, ket: "Pengeluaran salah atau dobel. Butuh hak Validasi dan alasan (minimal 5 karakter). Saldo kas kecil dikembalikan; di mkgkeu jurnal ditolak (belum di-post) atau dibalik (sudah di-post)." },
          ]}
        />
      </Paper>
      <Callout type="info" title="Draft yang dihapus juga berstatus Dibatalkan">
        Di daftar, draf yang dihapus tampil sebagai <b>Dibatalkan</b> dengan alasan "Draf dihapus". Bedanya dengan pembatalan dokumen
        Diajukan: draf yang dihapus tidak pernah mengurangi kas dan tidak pernah dikirim ke akuntansi.
      </Callout>

      <SubTitle id="alur-akuntansi">3.2 Status di akuntansi</SubTitle>
      <P>Setelah diajukan, halaman detail menampilkan bagian <Ui>Status di akuntansi</Ui> untuk pengajuan dan pembatalan:</P>
      <DocTable dense
        columns={[{ key: "s", label: "Status", width: 300 }, { key: "ket", label: "Arti dan tindakan" }]}
        rows={[
          { s: <b>Menunggu dikirim ke akuntansi</b>, ket: "Antre dikirim. Biasanya hanya beberapa detik." },
          { s: <b>Sedang dikirim</b>, ket: "Sedang diproses mkgkeu." },
          { s: <b>Diterima akuntansi (jurnal Disetujui, menunggu Post)</b>, ket: "Jurnal sudah ada di mkgkeu. Tinggal di-post akuntan." },
          { s: <b>Tertahan: perlu pemetaan akun di mkgkeu</b>, ket: "Akun beban atau kas kecil belum dipetakan di mkgkeu. Hubungi akuntan; setelah dipetakan, kiriman dicoba ulang otomatis." },
          { s: <b>Gagal dikirim (akan dicoba ulang)</b>, ket: "Gangguan sementara (misalnya mkgkeu tidak merespons). Tidak perlu tindakan kecuali berlangsung lama." },
          { s: <b>Gagal permanen — hubungi akunting</b>, ket: "Data ditolak mkgkeu. Pesan error tampil di sampingnya. Biasanya dokumen perlu dibatalkan lalu dibuat ulang." },
        ]}
      />

      <SubTitle id="alur-batal">3.3 Membatalkan dokumen yang sudah Diajukan</SubTitle>
      <DocTable
        columns={[{ key: "hal", label: "Hal", width: 220 }, { key: "efek", label: "Yang terjadi" }]}
        rows={[
          { hal: "Saldo kas kecil (mkgapp)", efek: "Dikembalikan sebesar total dokumen lewat mutasi kas masuk bertanggal hari pembatalan, berketerangan \"Batal <kode>: <alasan>\"." },
          { hal: "Jurnal belum di-post", efek: "Jurnal Disetujui di mkgkeu ditolak (status Ditolak). Tidak ada jurnal baru." },
          { hal: "Jurnal sudah di-post", efek: "mkgkeu membuat jurnal balik (reversal) sehingga beban dan kas kembali seperti semula." },
          { hal: "Dokumen", efek: "Status Dibatalkan, alasan tercatat. Tidak bisa dihidupkan lagi; buat dokumen baru bila perlu." },
        ]}
      />
    </DocSection>
  );
}
