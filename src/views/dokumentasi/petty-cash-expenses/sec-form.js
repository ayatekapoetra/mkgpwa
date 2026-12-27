"use client";

import { Callout, DocSection, DocTable, P, Steps, SubTitle, Ui } from "../components";

export default function SecForm() {
  return (
    <>
      <DocSection id="form" number="4" title="Keterangan layar"
        intro="Ada tiga layar: daftar, form buat/ubah draf, dan detail dokumen.">

        <SubTitle id="form-daftar">4.1 Daftar</SubTitle>
        <DocTable dense
          columns={[{ key: "b", label: "Bagian", width: 230 }, { key: "ket", label: "Keterangan" }]}
          rows={[
            { b: <b>Kartu ringkasan</b>, ket: "Jumlah dan nilai Draft (belum diajukan), jumlah Diajukan, total pengeluaran diajukan, dan jumlah yang dibatalkan untuk periode/filter yang sedang aktif." },
            { b: <Ui>Add Pengeluaran</Ui>, ket: "Membuka form draf baru. Tampil bila punya hak Tambah." },
            { b: <Ui>Filter</Ui>, ket: "Cari (kode, uraian, penerima, nama kas), status, rentang tanggal, bisnis unit, cabang, kas kecil, dan jumlah baris per halaman." },
            { b: <b>Kolom daftar</b>, ket: "Kode dan tanggal, kas kecil (beserta bisnis/cabang), uraian dan penerima, total, status. Tombol di kiri membuka detail." },
          ]}
        />

        <SubTitle id="form-buat">4.2 Form buat / ubah draf</SubTitle>
        <DocTable
          columns={[
            { key: "f", label: "Field", width: 160 },
            { key: "wajib", label: "Wajib", width: 70 },
            { key: "ket", label: "Keterangan" },
          ]}
          rows={[
            { f: <b>Bisnis unit</b>, wajib: "Ya", ket: "PT pemilik kas kecil. Mengganti bisnis unit mengosongkan kas, cabang, divisi, dan akun beban di semua baris." },
            { f: <b>Divisi</b>, wajib: "Tergantung PT", ket: "PT MKG otomatis Rental (R). PT MTK wajib memilih Rental, Mining, Eksplorasi, atau Umum (biaya bersama). Menentukan divisi pada baris beban di jurnal." },
            { f: <b>Kas kecil</b>, wajib: "Ya", ket: <>Kas kecil aktif milik bisnis unit itu. Di setiap pilihan tampil <b>saldo tersedia</b> (bagian 6). Kas bertanda <i>(belum dipetakan)</i> belum terhubung ke akun di mkgkeu: boleh disimpan sebagai draf, tetapi belum bisa diajukan.</> },
            { f: <b>Tanggal</b>, wajib: "Ya", ket: "Tanggal nota/pengeluaran. Tidak boleh melewati hari ini (WITA). Menjadi tanggal jurnal dan menentukan kode dokumen." },
            { f: <b>Cabang</b>, wajib: "Tidak", ket: "Untuk laporan per cabang. Harus cabang milik bisnis unit yang sama." },
            { f: <b>Penerima / toko</b>, wajib: "Tidak", ket: "Nama toko atau orang yang menerima uang. Maksimal 150 karakter." },
            { f: <b>Uraian</b>, wajib: "Ya", ket: "Ringkasan pengeluaran, misalnya \"Konsumsi rapat bulanan site Motui\". Menjadi keterangan jurnal. Maksimal 500 karakter." },
          ]}
        />
        <P>Bagian <b>Rincian biaya</b> berisi satu baris per jenis biaya (maksimal 50 baris):</P>
        <DocTable dense
          columns={[{ key: "k", label: "Kolom", width: 150 }, { key: "ket", label: "Keterangan" }]}
          rows={[
            { k: <b>Akun beban</b>, ket: "Hanya akun beban/biaya aktif milik bisnis unit itu yang sudah punya kode akun mkgkeu. Ketik kode atau nama untuk mencari." },
            { k: <b>Keterangan</b>, ket: "Rincian baris, misalnya \"Air mineral 2 dus\". Ikut tercatat di memo jurnal." },
            { k: <b>Qty</b>, ket: "Lebih dari 0, boleh desimal maksimal 3 angka di belakang koma (titik atau koma, contoh 2,5). Jangan memakai pemisah ribuan." },
            { k: <b>Satuan</b>, ket: "Pilih dari daftar satuan (pcs, liter, kg, dus, dan seterusnya)." },
            { k: <b>Harga</b>, ket: "Harga per satuan, lebih dari 0. Boleh format Indonesia: 1.500.000 atau 1.500.000,50." },
            { k: <b>Subtotal</b>, ket: "Otomatis = Qty × Harga, dibulatkan ke sen." },
          ]}
        />
        <P>
          Di bawah baris tampil <b>Total</b>. Bila total melebihi saldo tersedia kas kecil, angka total berubah merah dan muncul kotak
          error merah <i>Total pengeluaran melebihi saldo kas kecil</i>. Draf tetap bisa disimpan (lihat bagian 6).
        </P>

        <SubTitle id="form-detail">4.3 Detail dokumen</SubTitle>
        <DocTable dense
          columns={[{ key: "b", label: "Bagian / tombol", width: 220 }, { key: "ket", label: "Keterangan" }]}
          rows={[
            { b: <b>Kepala dokumen</b>, ket: "Tanggal, bisnis unit, divisi, cabang, kas kecil, saldo kas, penerima, uraian. Pada draf tertulis Saldo kas tersedia; setelah diajukan tertulis Saldo kas (mkgkeu)." },
            { b: <b>Kotak merah saldo</b>, ket: "Muncul pada draf yang totalnya melebihi saldo tersedia: Belum bisa diajukan: saldo kas kecil tidak cukup." },
            { b: <b>Foto nota</b>, ket: <>Tombol <Ui>Unggah nota</Ui> (JPG, JPEG, PNG, PDF; boleh beberapa sekaligus; maksimal 10 file). Klik gambar untuk pratinjau. Lampiran hanya bisa ditambah atau dihapus selama Draft.</> },
            { b: <b>Status di akuntansi</b>, ket: "Muncul setelah diajukan (lihat 3.2)." },
            { b: <b>Riwayat</b>, ket: "CREATE, UPDATE, ATTACH, DETACH, SUBMIT, CANCEL, DELETE_DRAFT beserta waktu, pengguna, dan alasan." },
            { b: <Ui>Ubah</Ui>, ket: "Draft saja." },
            { b: <Ui>Hapus Draf</Ui>, ket: "Draft saja." },
            { b: <Ui>Ajukan</Ui>, ket: "Draft saja. Nonaktif sampai ada minimal satu foto nota." },
            { b: <Ui>Batalkan</Ui>, ket: "Diajukan saja, hak Validasi." },
          ]}
        />
      </DocSection>

      <DocSection id="entry" number="5" title="Cara entry data"
        intro="Dari nota di tangan sampai jurnal di mkgkeu.">
        <Steps steps={[
          { title: "Pastikan saldo kas kecil cukup", body: <>Kalau kas hampir habis, ajukan pengisian dulu lewat <Ui>Chasier › Transfer Bank-Kas</Ui>. Pengeluaran yang melebihi saldo tidak bisa diajukan.</> },
          { title: "Buka form", body: <>Buka <Ui>Chasier › Petty Cash Expenses</Ui>, klik <Ui>Add Pengeluaran</Ui>.</> },
          { title: "Isi kepala dokumen", body: <>Pilih <b>Bisnis unit</b>, <b>Divisi</b> (bila diminta), <b>Kas kecil</b>, isi <b>Tanggal</b> sesuai nota, <b>Penerima / toko</b>, dan <b>Uraian</b>. Perhatikan saldo tersedia di bawah pilihan kas.</> },
          { title: "Isi rincian biaya", body: <>Satu baris per jenis biaya: akun beban, keterangan, qty, satuan, harga. Klik <Ui>Tambah baris</Ui> untuk baris berikutnya. Cocokkan <b>Total</b> dengan total nota.</> },
          { title: "Simpan draf", body: <>Klik <Ui>Simpan Draf</Ui>. Halaman pindah ke detail dokumen dengan kode <code>PCX…</code>.</> },
          { title: "Unggah foto nota", body: <>Klik <Ui>Unggah nota</Ui>, pilih foto/scan nota. Pastikan nominal dan tanggal di nota terbaca.</> },
          { title: "Ajukan", body: <>Klik <Ui>Ajukan</Ui>. Bila berhasil, status menjadi <b>Diajukan</b> dan kas kecil berkurang. Bila ditolak karena saldo, lihat bagian 6.</> },
          { title: "Pantau status akuntansi", body: <>Di detail, bagian <Ui>Status di akuntansi</Ui> harus menjadi <i>Diterima akuntansi</i>. Selebihnya urusan akuntan di mkgkeu.</> },
        ]} />
        <Callout type="tip" title="Satu nota, satu dokumen">
          Satu dokumen sebaiknya mewakili satu nota (atau satu kelompok nota dari hari dan keperluan yang sama). Dokumen yang kecil dan jelas
          lebih mudah diperiksa akuntan dan lebih mudah dibatalkan bila ada kesalahan.
        </Callout>
      </DocSection>
    </>
  );
}
