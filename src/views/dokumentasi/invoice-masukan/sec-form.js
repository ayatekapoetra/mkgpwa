"use client";

import { Callout, DocSection, DocTable, P, SubTitle, Ui } from "../components";

const COLS = [
  { key: "field", label: "Field", width: 210 },
  { key: "isi", label: "Isi / aturan" },
];

export default function SecForm() {
  return (
    <DocSection id="form" number="4" title="Keterangan form"
      intro="Form berubah sesuai jenis yang dipilih. Tanda * berarti wajib diisi. Angka di panel kanan (subtotal, PPN, PPh, netto) dihitung ulang oleh server setiap kali isian berubah, jadi angka yang tampil adalah angka yang akan disimpan.">

      <SubTitle id="form-umum">4.1 Jenis invoice (semua jenis)</SubTitle>
      <DocTable columns={COLS} rows={[
        { field: <b>Jenis invoice *</b>, isi: "Field pertama di form. Pilih salah satu dari enam jenis; isi form di bawahnya menyesuaikan. Jenis tidak bisa diganti setelah draf disimpan. Kalau salah jenis, batalkan draf lalu buat baru. Perbedaan empat jenis mitra dirangkum di bagian 1.3." },
      ]} />

      <SubTitle id="form-po">4.2 Jenis Purchase Order</SubTitle>
      <P>
        Setelah memilih jenis Purchase Order, form menampilkan kotak pencarian PO. Data invoice baru bisa diisi setelah PO dipilih.
        PT, divisi, cabang, dan pemasok tidak perlu diisi karena diambil dari PO.
      </P>
      <DocTable columns={COLS} rows={[
        { field: <b>Cari PO</b>, isi: <>Ketik minimal 2 karakter: no PO (boleh sebagian, contoh <code>2606022</code>), no faktur, nama pemasok, nama barang, atau part number. Hasil paling banyak 50. Kalau hanya ada satu hasil atau ketikan cocok persis dengan satu no PO, PO langsung terpilih.</> },
        { field: <b>PO yang muncul</b>, isi: "Hanya PO yang sudah di-close, punya faktur aktif, dan fakturnya belum dipakai Invoice Masukan lain yang masih hidup. PO yang tidak muncul berarti belum di-close atau sudah punya Invoice Masukan." },
        { field: <b>Kartu info PO</b>, isi: "Menampilkan PT, cabang, pemasok, kategori pemasok, dan akun hutangnya. Tombol Ganti PO untuk memilih PO lain (isian item akan direset)." },
        { field: <b>No invoice pemasok *</b>, isi: <>Nomor yang tertulis di invoice pemasok, ketik apa adanya. Sistem menolak nomor yang sudah dipakai untuk pemasok yang sama. Pemeriksaan mengabaikan huruf besar/kecil, spasi, dan tanda baca, jadi <code>INV-001</code> dianggap sama dengan <code>inv 001</code>.</> },
        { field: <b>Tgl invoice *</b>, isi: "Tanggal yang tertulis di invoice. Tidak boleh tanggal yang akan datang, dan tidak boleh sebelum tanggal PO di-close." },
        { field: <b>Tgl terima</b>, isi: "Opsional. Tanggal invoice fisik diterima finance. Tidak boleh sebelum tgl invoice." },
        { field: <b>TOP (hari)</b>, isi: "Lama tempo pembayaran, 0 sampai 365 hari. Kosong berarti memakai TOP pemasok." },
        { field: <b>Jatuh tempo</b>, isi: "Terisi otomatis: tgl invoice + TOP. Boleh diubah bila invoice menulis tanggal lain, asal tidak sebelum tgl invoice." },
        { field: <b>Uraian</b>, isi: "Catatan bebas, misalnya \"Oli mesin Mei 2026, site Morowali\"." },
      ]} />

      <P sx={{ mt: 1 }}><b>Tabel item yang ditagih</b></P>
      <DocTable dense columns={[{ key: "kolom", label: "Kolom", width: 210 }, { key: "arti", label: "Arti" }]} rows={[
        { kolom: "Kotak centang", arti: "Centang item yang ditagih di invoice ini. Item yang tidak dicentang tidak ikut dihitung." },
        { kolom: "Barang / jasa", arti: "Nama, kode, part number, dan keterangan item di PO." },
        { kolom: "Qty PO", arti: "Jumlah di PO, beserta catatan berapa yang sudah ditagih sebelumnya bila ada." },
        { kolom: <>Qty ditagih ✎</>, arti: "Klik untuk mengubah. Isi sesuai qty di invoice. Tidak boleh melebihi sisa yang belum ditagih." },
        { kolom: "Harga PO (DPP)", arti: "Harga satuan di PO, tanpa PPN." },
        { kolom: <>Harga ditagih ✎</>, arti: "Klik untuk mengubah. Isi harga satuan di invoice, tanpa PPN. Awalnya sama dengan harga PO." },
        { kolom: "Subtotal", arti: "Qty ditagih × harga ditagih." },
        { kolom: "Selisih", arti: "Subtotal invoice dikurangi subtotal PO untuk qty yang sama. Hijau 0 berarti cocok." },
      ]} />
      <Callout type="warning" title="Selisih harga">
        Kalau total selisih lebih dari Rp5, field <Ui>Alasan selisih harga *</Ui> muncul dan wajib diisi minimal 10 karakter.{" "}
        <b>PO cara lama:</b> selisih <b>hanya dicatat</b>. Nilai faktur PO dan jurnal tidak berubah. Bila selisih itu memang harus dibayar,
        ajukan perubahan nilai lewat <Ui>Koreksi Faktur</Ui> di menu Faktur Pembelian.
        <br /><b>PO cara baru (utang saat DO):</b> selisih <b>ikut dijurnal</b> ke akun Selisih Harga (bawaan 11040 Persediaan) dan nilai faktur PO
        disesuaikan menjadi nilai tagihan, jadi yang dibayar kasir sama dengan invoice. Qty ditagih juga dibatasi qty yang sudah di-DO.
      </Callout>

      <SubTitle id="form-mitra">4.3 Jenis Sewa dan Hutang Lain-lain (mitra)</SubTitle>
      <DocTable columns={COLS} rows={[
        { field: <b>PT *</b>, isi: "PT yang ditagih. Hanya PT yang sudah terhubung ke akuntansi yang muncul. Mengganti PT mengosongkan akun dan unit di baris tagihan." },
        { field: <b>Divisi</b>, isi: "MKG otomatis Rental (tidak bisa dipilih). MTK wajib memilih Rental, Mining (termasuk barging), Eksplorasi, atau Umum (biaya bersama). Beban sewa dicatat ke divisi ini." },
        { field: <b>Cabang</b>, isi: "Opsional. Cabang/site pemakai unit." },
        { field: <b>Mitra *</b>, isi: "Ketik nama atau kode mitra. Di bawah field tampil jenis mitra, NPWP/NIK, dan status PKP. Mitra harus aktif dan punya rekening aktif. Mitra internal (perusahaan grup) tidak bisa menagih PT-nya sendiri." },
        { field: <b>Rekening tujuan *</b>, isi: "Rekening mitra yang akan menerima pembayaran. Daftar diambil dari data mitra; kalau kosong, tambahkan rekening di Master › Mitra Bisnis." },
        { field: <b>No invoice mitra *</b>, isi: "Nomor yang tertulis di invoice mitra. Aturan dobel sama dengan PO: dicek per PT dan per mitra." },
        { field: <b>Tgl invoice *</b>, isi: "Tanggal di invoice, tidak boleh tanggal yang akan datang." },
        { field: <b>Tgl terima</b>, isi: "Opsional. Tanggal invoice diterima. Tidak boleh sebelum tgl invoice." },
        { field: <b>Periode awal / akhir</b>, isi: "Masa sewa yang ditagih. Wajib untuk tiga jenis Sewa, paling panjang 93 hari dalam satu invoice. Opsional untuk Hutang Lain-lain." },
        { field: <b>TOP (hari)</b>, isi: "0–365 hari. Terisi dari data mitra; boleh diubah." },
        { field: <b>Jatuh tempo</b>, isi: "Otomatis tgl invoice + TOP, boleh diubah, tidak boleh sebelum tgl invoice." },
        { field: <b>Akun hutang (kredit) *</b>, isi: "Terisi sesuai jenis (21006 / 21007 / 21008 / 21018, lihat bagian 1.3). Bisa diganti, tapi harus akun kewajiban dan bukan akun pajak." },
        { field: <b>Uraian</b>, isi: "Ringkasan tagihan, misalnya \"Sewa DT periode 1–30 Nov 2026\"." },
      ]} />

      <P sx={{ mt: 1 }}><b>Baris tagihan</b> (tombol <Ui>Tambah baris</Ui> untuk menambah)</P>
      <DocTable dense columns={[{ key: "kolom", label: "Field", width: 210 }, { key: "arti", label: "Isi / aturan" }]} rows={[
        { kolom: <b>Akun debit *</b>, arti: "Akun beban. Jenis Sewa DT dan Sewa Alat Berat terisi 51109 Beban Sewa Peralatan, Sewa Kendaraan terisi 51110 Beban Sewa Kendaraan. Hutang Lain-lain tidak punya bawaan, pilih sendiri. Bisa diganti. Tidak boleh akun kas/bank dan tidak boleh sama dengan akun hutang." },
        { kolom: <b>Unit</b>, arti: "Unit mitra yang ditagih. Wajib untuk jenis Sewa, opsional untuk Hutang Lain-lain. Yang muncul hanya unit milik mitra itu, berstatus external, dan terdaftar di PT yang sama. Daftar ini tidak disaring per jenis invoice, jadi pastikan unit sesuai jenisnya." },
        { kolom: <b>Uraian *</b>, arti: "Keterangan baris, misalnya \"Sewa DT-EXT-01 November 2026\"." },
        { kolom: "Satuan", arti: "JAM, HARI, BULAN, RIT, UNIT, atau LS (lumpsum)." },
        { kolom: <b>Qty *</b>, arti: "Jumlah jam / hari / ritase sesuai timesheet." },
        { kolom: <b>Harga *</b>, arti: "Harga per satuan sebelum PPN." },
        { kolom: "HM/KM awal / akhir", arti: "Angka hour meter atau kilometer di awal dan akhir periode. Tidak wajib, tapi sangat membantu penyetuju mencocokkan dengan timesheet." },
        { kolom: "Kena PPN", arti: "Dicentang bila baris ini dikenai PPN. Default tercentang." },
        { kolom: "Kena PPh", arti: "Dicentang bila baris ini menjadi dasar pemotongan PPh. Default tercentang." },
      ]} />

      <SubTitle id="form-pajak">4.4 Bagian pajak</SubTitle>
      <P>Bagian ini muncul untuk semua jenis, termasuk Purchase Order.</P>
      <DocTable columns={COLS} rows={[
        { field: <b>PPN</b>, isi: "Tanpa PPN atau Dengan PPN. Untuk mitra, Dengan PPN hanya bisa dipilih bila mitra PKP. Untuk PO, hanya bila item PO memang ber-PPN." },
        { field: <b>Tarif %</b>, isi: "Default 11." },
        { field: <b>No faktur pajak</b>, isi: "Nomor seri faktur pajak dari mitra/pemasok. Boleh dikosongkan dulu kalau faktur pajak belum diterima (lihat bagian 5.4)." },
        { field: <b>Tgl faktur pajak</b>, isi: "Tanggal pada faktur pajak." },
        { field: <b>PPN sesuai faktur pajak (opsional)</b>, isi: "Isi hanya bila PPN di faktur pajak berbeda sedikit dari hitungan sistem karena pembulatan. Selisih paling banyak Rp1.000. Bila diisi, Alasan perubahan PPN dan No faktur pajak wajib." },
        { field: <b>PPh dipotong</b>, isi: <>Tanpa PPh, PPh 23, PPh 4(2), atau PPh 21 (perseorangan). Default mengikuti setelan mitra. PPh 23 tarifnya tetap 2%, dan otomatis 4% bila mitra tidak punya NPWP/NIK yang valid.</> },
        { field: <b>Tarif PPh % *</b>, isi: "Muncul untuk PPh 4(2) (0,1–25%) dan PPh 21 (0,1–30%). Isi sesuai ketentuan objek pajaknya." },
        { field: <b>Alasan tanpa PPh *</b>, isi: "Muncul bila jenis Sewa, mitra punya setelan PPh, tapi Anda memilih Tanpa PPh. Contoh: \"Mitra punya SKB PPh 23 no ... berlaku s.d. Des 2026\"." },
      ]} />

      <SubTitle id="form-lampiran">4.5 Lampiran</SubTitle>
      <DocTable columns={[{ key: "jenis", label: "Jenis lampiran", width: 210 }, { key: "ket", label: "Kapan dibutuhkan" }]} rows={[
        { jenis: <b>Scan invoice</b>, ket: "Wajib untuk semua jenis sebelum diajukan." },
        { jenis: <b>Rekap timesheet</b>, ket: "Wajib untuk tiga jenis Sewa sebelum diajukan." },
        { jenis: <b>Faktur pajak</b>, ket: "Wajib bila invoice ber-PPN, tapi boleh menyusul. Bisa diunggah saat Draft, Menunggu Persetujuan, atau sesudah Disetujui. Selama belum ada, invoice menampilkan peringatan faktur pajak belum diterima." },
        { jenis: "BAST", ket: "Opsional. Berita acara serah terima, bila ada." },
        { jenis: "Lainnya", ket: "Opsional. Dokumen pendukung lain." },
      ]} />
      <Callout type="info" title="Unggah dan hapus lampiran">
        Selama Draft, pembuat bebas menambah dan menghapus lampiran apa pun. Selama Menunggu Persetujuan, penyetuju masih bisa
        menambah lampiran. Sesudah diajukan, yang masih bisa diunggah oleh pembuat hanya <b>faktur pajak</b> (sampai invoice
        Disetujui). Faktur pajak yang diunggah sesudah pengajuan boleh dihapus atau diganti; lampiran lain sudah terkunci.
      </Callout>

      <SubTitle id="form-pd">4.6 Jenis Pengajuan Dana</SubTitle>
      <P>
        Langkah pertama: pilih faktur Pengajuan Dana yang ditagih. Daftar 50 faktur terbaru yang menunggu invoice langsung tampil; ketik no PD,
        no faktur, narasi, atau nama pemasok lalu <Ui>Cari</Ui> / Enter untuk menyaring. Setelah dipilih, kartu PD tampil di atas form
        (PT, divisi, cabang, pemasok, rekening, faktur, dan nilai PD). Tombol <Ui>Ganti PD</Ui> mengulang pilihan selama draf belum disimpan.
      </P>
      <DocTable columns={COLS} rows={[
        { field: <b>No invoice pemasok *</b>, isi: "Sesuai dokumen invoice pemasok. Nomor yang sama tidak boleh dipakai dua kali untuk pemasok yang sama di PT yang sama." },
        { field: <b>Tgl invoice *</b>, isi: "Tanggal di invoice pemasok. Tidak boleh di masa depan." },
        { field: "TOP (hari) / Jatuh tempo", isi: "TOP terisi dari master pemasok. Jatuh tempo otomatis tgl invoice + TOP, boleh diketik manual." },
        { field: <b>Akun hutang (kredit) *</b>, isi: "Terisi dari kategori pemasok (tabel 6.3); pemasok tanpa kategori memakai 21018 Utang Pihak Ke-3. Boleh diganti dengan akun hutang lain." },
        { field: "Uraian", isi: "Terisi dari narasi PD. Boleh diubah." },
        { field: <b>Baris tagihan</b>, isi: "Disalin dari item PD tanpa baris PPN. Satuan PD yang tidak ada di daftar (misal karton, pax) menjadi UNIT; satuan asalnya tampil di bawah field. Akun debit, qty, dan harga boleh diubah sesuai invoice. Subtotal semua baris tidak boleh melebihi nilai PD (DPP)." },
        { field: "PPN", isi: "Terisi Dengan PPN bila PD ber-PPN. Invoice ber-PPN berarti pemasok dianggap PKP." },
        { field: "Jenis WP pemasok", isi: "Badan atau Perseorangan. Wajib bila memotong PPh." },
        { field: "NPWP / NIK pemasok", isi: "NPWP 15 atau 16 digit; NIK 16 digit (muncul untuk Perseorangan). Tanpa NPWP dan NIK, tarif PPh 23 menjadi 4%." },
      ]} />
      <Callout type="info" title="Yang tidak bisa diubah">
        PT, cabang, divisi, pemasok, dan rekening tujuan mengikuti PD. Bila salah, perbaiki lewat Pengajuan Dana, bukan di Invoice Masukan.
      </Callout>
    </DocSection>
  );
}
