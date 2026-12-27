"use client";

import { Callout, DocSection, P, Steps, SubTitle, Ui } from "../components";

export default function SecEntry() {
  return (
    <DocSection id="entry" number="5" title="Cara entry data"
      intro="Siapkan dulu dokumennya sebelum membuka form: invoice asli (atau scan-nya), faktur pajak bila ada, dan rekap timesheet untuk tagihan sewa. Lampiran diunggah di halaman detail setelah draf disimpan.">

      <SubTitle id="entry-po">5.1 Invoice pembelian dari pemasok (PO)</SubTitle>
      <Steps steps={[
        { title: "Buka form", body: <>Masuk ke <Ui>Chasier › Invoice Masukan</Ui>, klik <Ui>Buat Invoice</Ui>. Pada <b>Jenis invoice</b> pilih <b>Purchase Order</b>.</> },
        { title: "Cari PO", body: <>Ketik no PO yang tertulis di invoice pemasok. Kalau invoice tidak mencantumkan no PO, cari pakai nama pemasok atau nama barang. Klik PO yang benar. Bila PO tidak ketemu, cek apakah PO sudah di-close dan belum punya Invoice Masukan.</> },
        { title: "Isi data invoice pemasok", body: <>Ketik <b>No invoice pemasok</b> persis seperti di dokumen, lalu <b>Tgl invoice</b>. Biarkan TOP kosong agar memakai TOP pemasok, kecuali invoice menyebut tempo lain. Periksa <b>Jatuh tempo</b> yang muncul.</> },
        { title: "Cocokkan item", body: <>Di tabel <b>Item yang ditagih</b>, centang hanya item yang ada di invoice. Klik angka di kolom <b>Qty ditagih</b> atau <b>Harga ditagih</b> bila berbeda dengan invoice. Harga yang diketik adalah harga satuan <b>sebelum PPN</b>. Lihat kolom Selisih: kalau semuanya 0, harga cocok.</> },
        { title: "Isi pajak", body: <>Bila invoice ber-PPN, pilih <b>Dengan PPN</b> dan isi no faktur pajak bila sudah ada. PPh dipotong biasanya <b>Tanpa PPh</b> untuk pembelian barang. Cocokkan <b>Netto dibayar ke pemasok</b> di panel kanan dengan total di invoice.</> },
        { title: "Simpan draf", body: <>Klik <Ui>Simpan draf</Ui>. Bila ada yang salah, daftar kesalahan tampil di bawah form. Setelah tersimpan, halaman pindah ke detail invoice dengan kode seperti <code>IVX1-2612-0001</code>.</> },
        { title: "Unggah lampiran lalu ajukan", body: <>Di halaman detail, unggah <b>Scan invoice</b> (wajib) dan faktur pajak bila sudah ada. Klik <Ui>Ajukan</Ui>. Status berubah menjadi <b>Menunggu Persetujuan</b>.</> },
      ]} />

      <SubTitle id="entry-mitra">5.2 Invoice sewa unit dari mitra</SubTitle>
      <Steps steps={[
        { title: "Pilih jenis dan PT", body: <>Klik <Ui>Buat Invoice</Ui>, pilih jenis <b>Sewa Dump Truck</b>, <b>Sewa Alat Berat</b>, atau <b>Sewa Kendaraan</b> sesuai unit yang ditagih. Pilih <b>PT</b>. Untuk MTK, pilih juga <b>Divisi</b> pemakai unit.</> },
        { title: "Pilih mitra dan rekening", body: <>Ketik nama mitra. Periksa keterangan di bawah field: NPWP dan status PKP menentukan PPN dan tarif PPh. Pilih <b>Rekening tujuan</b>; pastikan sama dengan rekening yang tertulis di invoice.</> },
        { title: "Isi data invoice", body: <>Isi <b>No invoice mitra</b>, <b>Tgl invoice</b>, dan <b>Periode awal/akhir</b> sesuai masa sewa di invoice. Akun hutang sudah terisi sesuai jenis; tidak perlu diubah kecuali diminta akuntan.</> },
        { title: "Isi satu baris per unit", body: <>Untuk tiap unit: pilih <b>Unit</b>, tulis uraian, pilih satuan (JAM, HARI, RIT, dan seterusnya), isi <b>Qty</b> dari rekap timesheet dan <b>Harga</b> per satuan sebelum PPN. Isi HM/KM awal dan akhir bila tersedia. Klik <Ui>Tambah baris</Ui> untuk unit berikutnya. Biaya lain dalam invoice yang sama (misal mobilisasi) bisa ditulis sebagai baris sendiri dengan satuan LS.</> },
        { title: "Isi pajak", body: <>Pilih PPN sesuai invoice. Periksa <b>PPh dipotong</b>: umumnya PPh 23 untuk sewa alat. Bila mitra tidak punya NPWP, tarif PPh 23 otomatis 4%. Bila ada baris yang tidak kena PPN atau PPh, hilangkan centang <b>Kena PPN</b> / <b>Kena PPh</b> di baris itu.</> },
        { title: "Cocokkan angka", body: <>Bandingkan <b>Total tagihan</b> di panel kanan dengan total invoice mitra. <b>Netto dibayar ke mitra</b> adalah total dikurangi PPh; angka inilah yang nanti ditransfer. Jangan menyesuaikan harga hanya supaya total sama; cari baris yang beda.</> },
        { title: "Simpan, lampirkan, ajukan", body: <>Klik <Ui>Simpan draf</Ui>. Di halaman detail unggah <b>Scan invoice</b> dan <b>Rekap timesheet</b> (keduanya wajib), lalu klik <Ui>Ajukan</Ui>.</> },
      ]} />
      <Callout type="tip" title="Hutang Lain-lain">
        Langkahnya sama dengan sewa, dengan tiga perbedaan: periode tidak wajib, unit tidak wajib, dan akun debit dipilih sendiri
        sesuai jenis biaya (misalnya 51138 untuk sewa gudang). Lampiran wajib hanya scan invoice.
      </Callout>

      <Callout type="tip" title="Invoice pemasok atas Pengajuan Dana kredit">
        Pilih jenis <b>Pengajuan Dana</b>, klik faktur PD yang sesuai (atau cari no PD), lalu isi no invoice pemasok dan tanggalnya. Sesuaikan
        baris dengan invoice (qty dan harga sebelum PPN), isi data pajak pemasok bila memotong PPh, simpan draf, unggah <b>Scan invoice</b>,
        dan ajukan. Keterangan field ada di bagian 4.6.
      </Callout>

      <SubTitle id="entry-setuju">5.3 Memeriksa dan menyetujui</SubTitle>
      <P>Penyetuju membuka invoice berstatus Menunggu Persetujuan dari daftar (filter status <b>Diajukan</b>), lalu memeriksa:</P>
      <Steps steps={[
        { title: "Dokumen", body: "Buka lampiran. Nomor invoice, tanggal, nama penagih, dan rekening di sistem harus sama dengan dokumen." },
        { title: "Isi tagihan", body: "Untuk PO: item dan qty sesuai barang yang diterima, alasan selisih harga masuk akal. Untuk sewa: qty per unit sesuai timesheet, harga sesuai kontrak sewa." },
        { title: "Pajak", body: "PPN hanya bila penagih PKP. Jenis dan tarif PPh sesuai objek pajaknya. Alasan tanpa PPh, bila ada, didukung dokumen (misal SKB)." },
        { title: "Putuskan", body: <><Ui>Setujui</Ui> bila semua benar. <Ui>Kembalikan</Ui> bila ada yang perlu diperbaiki pembuat; tulis jelas apa yang salah. <Ui>Tolak</Ui> hanya bila invoice memang tidak boleh diproses, misalnya tagihan dobel atau bukan untuk perusahaan kita.</> },
      ]} />

      <SubTitle id="entry-pajak">5.4 Faktur pajak yang datang belakangan</SubTitle>
      <P>
        Mitra dan pemasok sering mengirim faktur pajak beberapa hari setelah invoice. Invoice tetap boleh diajukan dan disetujui tanpa faktur pajak;
        sistem hanya memberi peringatan.
      </P>
      <Steps steps={[
        { title: "Saat entry", body: "Pilih Dengan PPN, isi tarif. No faktur pajak dikosongkan." },
        { title: "Saat faktur pajak datang", body: <>Buka invoice (status apa pun selama belum dibatalkan), unggah lampiran jenis <b>Faktur pajak</b>. Kalau salah file, file itu bisa dihapus lalu unggah ulang.</> },
        { title: "Di akuntansi", body: <>Untuk invoice mitra yang disetujui tanpa no faktur pajak, PPN dicatat di akun <b>11030 PPN Masukan - Pending</b>. Akuntan memindahkannya ke PPN Masukan lewat mkgkeu menu <Ui>Jurnal › Penerimaan Faktur Pajak</Ui>.</> },
      ]} />

      <SubTitle id="entry-batal">5.5 Mengubah atau membatalkan</SubTitle>
      <Steps steps={[
        { title: "Masih Draft", body: <>Klik <Ui>Ubah</Ui> di halaman detail, perbaiki, simpan. Draf yang tidak dipakai dibatalkan dengan <Ui>Batalkan</Ui> (butuh hak Hapus dan alasan).</> },
        { title: "Menunggu Persetujuan", body: "Tidak bisa diubah langsung. Minta penyetuju menekan Kembalikan; invoice kembali ke Draft dan bisa diubah." },
        { title: "Sudah Disetujui, belum dibayar", body: <>User dengan hak Validasi menekan <Ui>Batalkan</Ui> dan menulis alasan. Setelah itu buat invoice baru yang benar.</> },
        { title: "Sudah dibayar", body: "Batalkan dulu pembayarannya di Orders Payments. Setelah tidak ada pembayaran aktif, invoice baru bisa dibatalkan." },
      ]} />
      <Callout type="warning" title="Dua orang membuka invoice yang sama">
        Bila muncul pesan <b>Invoice sudah diubah pengguna lain. Muat ulang halaman.</b>, berarti ada user lain yang menyimpan atau
        memproses invoice itu setelah Anda membukanya. Muat ulang halaman, periksa statusnya, lalu ulangi bila masih perlu.
      </Callout>
    </DocSection>
  );
}
