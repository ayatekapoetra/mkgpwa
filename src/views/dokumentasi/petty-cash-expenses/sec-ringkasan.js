"use client";

import { Bullets, Callout, DocSection, DocTable, P, SubTitle, Ui } from "../components";

export default function SecRingkasan() {
  return (
    <>
      <DocSection id="ringkasan" number="1" title="Apa itu Petty Cash Expenses"
        intro="Petty Cash Expenses adalah tempat mencatat pengeluaran kecil yang dibayar tunai dari kas kecil: konsumsi, ATK, bensin kendaraan operasional, ongkos kirim, fotokopi, dan sejenisnya. Satu dokumen = satu nota atau satu kelompok pengeluaran dari satu kas kecil.">
        <P>
          Menu ada di <Ui>Chasier › Petty Cash Expenses</Ui> (alamat <code>/petty-cash-expenses</code>). Kasir mencatat pengeluaran,
          melampirkan foto nota, lalu mengajukan. Saat diajukan, saldo kas kecil langsung berkurang dan aplikasi akuntansi (mkgkeu)
          membuat jurnalnya. Persetujuan dan posting jurnal dilakukan akuntan di mkgkeu, bukan di mkgapp.
        </P>

        <SubTitle id="ringkasan-posisi">1.1 Posisi dalam siklus kas kecil</SubTitle>
        <DocTable
          columns={[
            { key: "langkah", label: "Langkah", width: 220 },
            { key: "menu", label: "Menu", width: 230 },
            { key: "ket", label: "Keterangan" },
          ]}
          rows={[
            { langkah: <b>Isi kas kecil</b>, menu: <Ui>Chasier › Transfer Bank-Kas</Ui>, ket: "Uang dipindah dari rekening bank (Bank → Kas) atau dari kas lain (Kas → Kas) ke kas kecil. Inilah yang menambah saldo kas kecil." },
            { langkah: <b>Belanja / bayar tunai</b>, menu: "—", ket: "Kasir membayar dan menyimpan nota." },
            { langkah: <b>Catat pengeluaran</b>, menu: <Ui>Chasier › Petty Cash Expenses</Ui>, ket: "Dokumen ini: rincian biaya per akun beban, foto nota, lalu Ajukan." },
            { langkah: <b>Jurnal</b>, menu: "mkgkeu", ket: "Jurnal Debit beban / Kredit kas kecil dibuat otomatis berstatus Disetujui. Akuntan memeriksa lalu mem-post." },
          ]}
        />
        <Callout type="warning" title="Bukan untuk pembelian lewat PO atau Pengajuan Dana">
          Barang yang dibeli lewat Purchase Order dicatat di alur PO, dan dana yang dimintakan lewat Pengajuan Dana dicatat di Pengajuan Dana.
          Petty Cash Expenses hanya untuk pengeluaran tunai kecil yang dibayar langsung dari kas kecil. Jangan mencatat pengeluaran yang sama dua kali.
        </Callout>

        <SubTitle id="ringkasan-hasil">1.2 Yang terjadi saat diajukan</SubTitle>
        <Bullets items={[
          <>Saldo kas kecil di mkgapp berkurang sebesar total dokumen (tercatat sebagai mutasi kas keluar).</>,
          <>Data dikirim ke mkgkeu dan menjadi jurnal <b>Debit akun beban per baris / Kredit akun kas kecil</b>, berstatus <b>Disetujui</b>.</>,
          <>Dokumen terkunci: tidak bisa diubah, lampiran tidak bisa ditambah atau dihapus. Koreksi hanya lewat <Ui>Batalkan</Ui> lalu buat dokumen baru.</>,
        ]} />
      </DocSection>

      <DocSection id="peran" number="2" title="Siapa melakukan apa"
        intro="Hak akses mengikuti pengaturan hak menu Petty Cash Expenses. Developer dan administrator punya akses penuh.">
        <DocTable
          columns={[
            { key: "hak", label: "Hak menu", width: 130 },
            { key: "boleh", label: "Yang bisa dilakukan" },
            { key: "siapa", label: "Biasanya", width: 220 },
          ]}
          rows={[
            { hak: <b>Lihat</b>, boleh: "Membuka daftar dan detail dokumen.", siapa: "Kasir, admin keuangan, akuntan" },
            { hak: <b>Tambah</b>, boleh: "Membuat draf, mengubah draf, mengunggah/menghapus foto nota, mengajukan, dan menghapus draf.", siapa: "Kasir" },
            { hak: <b>Ubah</b>, boleh: "Mengubah draf, mengelola foto nota, dan mengajukan.", siapa: "Kasir" },
            { hak: <b>Hapus</b>, boleh: "Menghapus draf.", siapa: "Kasir" },
            { hak: <b>Validasi</b>, boleh: "Membatalkan dokumen yang sudah Diajukan (saldo kas dikembalikan, jurnal ditolak atau dibalik).", siapa: "Kepala kasir / admin keuangan" },
          ]}
        />
        <P>
          Akuntan bekerja di mkgkeu: memeriksa jurnal kas kecil yang masuk, mem-post, atau menolaknya. Akuntan juga memetakan kas kecil
          ke akun kas di mkgkeu (Pengaturan › Mapping) dan menginput saldo awal tiap kas kecil.
        </P>
      </DocSection>
    </>
  );
}
