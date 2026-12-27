"use client";

import { Bullets, Calc, Callout, CaseCard, DocSection, Journal, Label, P, Ui } from "../components";

export default function SecKasus() {
  return (
    <DocSection id="kasus" number="8" title="Contoh kasus"
      intro="Angka dan nama di contoh ini rekaan untuk memperjelas cara kerja; tidak merujuk ke transaksi tertentu.">

      <CaseCard id="kasus-1" number={1} title="Belanja konsumsi dan ATK dalam satu nota" tags={["Normal", "PT MTK", "Divisi Mining"]}
        situation="Kasir site membeli 3 dus air mineral @ Rp 45.000 dan 2 rim kertas @ Rp 62.500 di satu toko, dibayar dari Kas Kecil Motui. Saldo tersedia Rp 683.000.">
        <Bullets ordered items={[
          <>Add Pengeluaran: Bisnis unit MTK, Divisi <b>Mining</b>, Kas kecil <b>Kas Kecil Motui</b>, Tanggal nota, Penerima <i>Toko Sumber Rejeki</i>, Uraian <i>Konsumsi & ATK kantor site</i>.</>,
          <>Baris 1: akun beban konsumsi, qty 3, satuan dus, harga 45.000. Baris 2: akun beban ATK, qty 2, satuan rim, harga 62.500.</>,
          <>Simpan Draf, unggah foto nota, Ajukan.</>,
        ]} />
        <Calc rows={[["Baris 1: 3 × Rp 45.000", "Rp 135.000"], ["Baris 2: 2 × Rp 62.500", "Rp 125.000"], ["Total", "Rp 260.000", { bold: true }], ["Saldo tersedia setelah diajukan", "Rp 423.000"]]} />
        <Journal title="Jurnal di mkgkeu (Disetujui, divisi M)"
          lines={[["Beban konsumsi", "135.000", "—"], ["Beban ATK", "125.000", "—"], ["    Kas Kecil Motui", "—", "260.000"]]} />
      </CaseCard>

      <CaseCard id="kasus-2" number={2} title="Saldo kas kecil tidak cukup" tags={["Saldo kurang", "Transfer Bank-Kas"]}
        situation="Kasir mencatat servis genset Rp 1.250.000. Saldo tersedia Kas Kecil Motui hanya Rp 423.000.">
        <Bullets ordered items={[
          <>Saat mengisi form, total berubah merah dan muncul kotak <i>Total pengeluaran melebihi saldo kas kecil … kurang Rp 827.000</i>. Kasir tetap menyimpan draf dan mengunggah nota.</>,
          <>Tombol Ajukan ditolak dengan pesan: <i>Total pengeluaran Rp 1.250.000 melebihi saldo kas kecil Rp 423.000; kurang Rp 827.000. Isi kas kecil lewat Cashier › Transfer Bank-Kas, lalu ajukan lagi.</i></>,
          <>Admin keuangan mengajukan <Ui>Transfer Bank-Kas</Ui> Rp 3.000.000 ke Kas Kecil Motui. Begitu jurnal transfernya tercatat di mkgkeu, saldo tersedia menjadi Rp 3.423.000.</>,
          <>Kasir memuat ulang detail draf, lalu Ajukan. Berhasil; saldo tersedia menjadi Rp 2.173.000.</>,
        ]} />
      </CaseCard>

      <CaseCard id="kasus-3" number={3} title="Dua pengajuan berturut-turut" tags={["Saldo tersedia", "Antrean akuntansi"]}
        situation="Saldo tersedia Kas Kecil Jakarta Rp 500.000. Kasir A mengajukan Rp 400.000; beberapa detik kemudian, sebelum jurnal A masuk mkgkeu, kasir B mengajukan Rp 300.000 dari kas yang sama.">
        <P>
          Pengajuan B dihitung dengan saldo mkgkeu Rp 500.000 dikurangi Rp 400.000 milik A yang belum diterima akuntansi, jadi saldo
          tersedia Rp 100.000. B ditolak dengan pesan yang menyebut pengurangan itu:
          <i> … melebihi saldo kas kecil Rp 100.000 (saldo mkgkeu Rp 500.000 dikurangi Rp 400.000 pengeluaran lain yang sudah diajukan tetapi belum diterima akuntansi); kurang Rp 200.000.</i>
        </P>
      </CaseCard>

      <CaseCard id="kasus-4" number={4} title="Salah nominal setelah diajukan" tags={["Batalkan", "Buat ulang"]}
        situation="Pengeluaran bensin Rp 150.000 tercatat Rp 1.500.000 dan sudah diajukan. Akuntan belum mem-post jurnalnya.">
        <Bullets ordered items={[
          <>Pengguna dengan hak Validasi membuka detail, klik <Ui>Batalkan</Ui>, mengisi alasan <i>"Salah ketik nominal, seharusnya 150.000"</i>.</>,
          <>Saldo kas kecil dikembalikan Rp 1.500.000. Di mkgkeu, jurnal yang masih Disetujui ditolak.</>,
          <>Kasir membuat dokumen baru dengan nominal yang benar, melampirkan nota, lalu Ajukan.</>,
        ]} />
        <Label>Bila jurnal sudah di-post</Label>
        <P>Langkahnya sama. Bedanya, mkgkeu membuat jurnal balik (Debit kas kecil / Kredit beban Rp 1.500.000) alih-alih menolak jurnal.</P>
        <Callout type="tip">Jangan mencoba "mengimbangi" kesalahan dengan dokumen Petty Cash lain bernilai negatif atau pengurangan. Batalkan lalu buat ulang.</Callout>
      </CaseCard>
    </DocSection>
  );
}
