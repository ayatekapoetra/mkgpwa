"use client";

import { Bullets, Calc, Callout, CaseCard, DocSection, Journal, Label, P, Ui } from "../components";

export default function SecKasus() {
  return (
    <DocSection id="kasus" number="7" title="Contoh kasus"
      intro="Angka di contoh ini rekaan untuk memperjelas cara kerja; nama barang dan nilai tidak merujuk ke transaksi tertentu.">

      <CaseCard id="kasus-1" number={1} title="Ban hilang di perjalanan, klaim ke ekspedisi" tags={["Surat jalan", "Klaim ekspedisi", "Utang saat DO"]}
        situation="PO 10 ban @ DPP Rp 2.500.000 (PO cara baru). Pemasok menyerahkan 10 ban (DO), semuanya dimuat ke satu surat jalan. Gudang site hanya menerima 8. Sopir ekspedisi menandatangani berita acara kehilangan 2 ban, dan ekspedisi bersedia mengganti.">
        <Label>Yang dilakukan</Label>
        <Bullets ordered items={[
          <>Gudang mencatat penerimaan 8 ban di <Ui>Penerimaan Barang</Ui> seperti biasa.</>,
          <>Buat Tutup Selisih Kirim: Tahap <b>Surat jalan belum diterima</b>, Disposisi <b>Klaim ke ekspedisi</b>. Baris surat jalan menunjukkan Kirim 10, Terima 8, Bisa ditutup 2. Qty tutup 2.</>,
          <>Unggah berita acara, Ajukan. Staf keuangan menyetujui.</>,
        ]} />
        <Label>Perhitungan</Label>
        <Calc rows={[["Qty tutup", "2"], ["DPP per unit (tercatat saat DO)", "Rp 2.500.000"], ["Nilai ditutup", "Rp 5.000.000", { bold: true }]]} />
        <Journal title="Jurnal di mkgkeu" lines={[["11023 Piutang Pihak ke-3", "5.000.000", "—"], ["    11021 Persediaan Dalam Perjalanan", "—", "5.000.000"]]} />
        <P>
          Surat jalan otomatis menjadi <b>receiving</b> karena semua itemnya sudah diterima atau ditutup. Saldo dalam perjalanan item PO itu
          menjadi 0. Keuangan menagih Rp 5.000.000 ke ekspedisi; saat uangnya diterima, akuntan menutup piutang 11023.
        </P>
      </CaseCard>

      <CaseCard id="kasus-2" number={2} title="Sisa DO tidak jadi dikirim pemasok" tags={["DO", "Klaim pemasok", "Utang saat DO"]}
        situation="DO pemasok berisi 50 filter oli @ DPP Rp 120.000 (PO cara baru). Baru 40 yang dimuat ke surat jalan. Pemasok menyatakan stok habis dan 10 sisanya tidak akan dikirim.">
        <Label>Yang dilakukan</Label>
        <Bullets ordered items={[
          <>Buat Tutup Selisih Kirim: Tahap <b>DO belum dikirim</b>, Disposisi <b>Klaim ke pemasok</b>. Baris DO menunjukkan Kirim 50, Terima 40, Bisa ditutup 10.</>,
          <>Lampirkan surat/pernyataan pemasok sebagai berita acara, Ajukan, lalu disetujui.</>,
        ]} />
        <Calc rows={[["Qty tutup", "10"], ["DPP per unit", "Rp 120.000"], ["Nilai ditutup", "Rp 1.200.000", { bold: true }]]} />
        <Journal title="Jurnal di mkgkeu" lines={[["11023 Piutang Pihak ke-3", "1.200.000", "—"], ["    11021 Persediaan Dalam Perjalanan", "—", "1.200.000"]]} />
        <Callout type="warning" title="Perhatikan Utang Belum Ditagih">
          Saat DO, utang 50 filter sudah diakui sebagai <b>Utang Belum Ditagih</b> (Rp 6.000.000). Kalau pemasok kemudian hanya menagih 40
          filter di Invoice Masukan, Utang Belum Ditagih untuk 10 filter (Rp 1.200.000) tetap tersisa, sementara piutang klaim ke pemasok
          juga Rp 1.200.000. Tutup Selisih Kirim tidak menyelesaikan pasangan ini secara otomatis. Beri tahu akuntan supaya keduanya
          disaling-hapuskan dengan jurnal penyesuaian.
        </Callout>
      </CaseCard>

      <CaseCard id="kasus-3" number={3} title="Semen rusak, tidak ada pihak yang bisa ditagih" tags={["Surat jalan", "Dibebankan", "Cara lama"]}
        situation="Surat jalan berisi 100 sak semen dari PO cara lama, DPP per unit item PO Rp 65.000. Hujan deras di perjalanan; 5 sak mengeras dan ditolak gudang. Ekspedisi milik sendiri, pemasok tidak bertanggung jawab.">
        <Bullets ordered items={[
          <>Gudang menerima 95 sak. Buat Tutup Selisih Kirim: Tahap <b>Surat jalan belum diterima</b>, Disposisi <b>Dibebankan</b>, Qty tutup 5.</>,
          <>Lampirkan berita acara kerusakan beserta foto, Ajukan, lalu disetujui.</>,
        ]} />
        <Journal title="Jurnal di mkgkeu (5 × Rp 65.000)" lines={[["71101 Beban Lain-lain", "325.000", "—"], ["    11021 Persediaan Dalam Perjalanan", "—", "325.000"]]} />
        <P>Item cara lama tetap dijurnal, tetapi tidak ada buku bantu barang dalam perjalanan per item PO yang ikut dikurangi.</P>
      </CaseCard>

      <CaseCard id="kasus-4" number={4} title="Ditolak karena disposisi salah" tags={["Tolak", "Buat ulang"]}
        situation="Gudang mengajukan 3 aki hilang dengan disposisi Dibebankan. Penyetuju membaca berita acara dan melihat ekspedisi sudah menyatakan bersedia mengganti.">
        <Bullets ordered items={[
          <>Penyetuju klik <Ui>Tolak</Ui> dengan alasan <i>"Ekspedisi bersedia ganti, gunakan Klaim ke ekspedisi"</i>.</>,
          <>Qty 3 aki yang ditahan dokumen itu otomatis tersedia lagi di daftar Bisa ditutup.</>,
          <>Gudang membuat dokumen baru dengan disposisi <b>Klaim ke ekspedisi</b>, melampirkan berita acara yang sama, lalu mengajukan ulang.</>,
        ]} />
      </CaseCard>
    </DocSection>
  );
}
