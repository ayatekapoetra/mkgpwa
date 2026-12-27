"use client";

import { Callout, DocSection, DocTable, P, Steps, SubTitle, Ui } from "../components";

export default function SecForm() {
  return (
    <>
      <DocSection id="form" number="4" title="Keterangan layar"
        intro="Halaman terdiri dari daftar dokumen, form Buat (jendela pop-up), dan jendela detail dokumen.">

        <SubTitle id="form-daftar">4.1 Daftar dokumen</SubTitle>
        <P>
          Judul kartu: <b>Sisa DO / surat jalan yang tidak akan datang</b>. Tombol <Ui>Buat</Ui> hanya tampil untuk pengguna dengan hak
          tambah/ubah. Klik satu baris untuk membuka detailnya.
        </P>
        <DocTable dense
          columns={[{ key: "f", label: "Filter / kolom", width: 200 }, { key: "ket", label: "Keterangan" }]}
          rows={[
            { f: <b>Cari kode / alasan</b>, ket: "Cari berdasarkan kode dokumen (SCL-…) atau potongan teks alasan. Tekan Enter atau klik di luar kotak." },
            { f: <b>Status, PT, Dari, Sampai</b>, ket: "Menyaring daftar. Tanggal yang disaring adalah tanggal kejadian dokumen, bukan tanggal dibuat." },
            { f: <b>Kode</b>, ket: <>Nomor dokumen berpola <code>SCL-YYMM-nnnnn</code>, contoh <code>SCL-2701-00003</code> = dokumen ke-3 dengan tanggal kejadian Januari 2027.</> },
            { f: <b>Tahap</b>, ket: "DO (DO belum dikirim) atau Surat jalan (surat jalan belum diterima)." },
            { f: <b>Item, DPP</b>, ket: "Jumlah baris barang dan total nilai DPP yang ditutup." },
          ]}
        />

        <SubTitle id="form-buat">4.2 Form Buat Tutup Selisih Kirim</SubTitle>
        <DocTable
          columns={[
            { key: "f", label: "Field", width: 170 },
            { key: "wajib", label: "Wajib", width: 70 },
            { key: "ket", label: "Keterangan" },
          ]}
          rows={[
            { f: <b>PT</b>, wajib: "Ya", ket: "PT pemilik DO/surat jalan. Daftar item baru dimuat setelah PT dipilih." },
            { f: <b>Tahap</b>, wajib: "Ya", ket: "DO belum dikirim (sisa di pemasok) atau Surat jalan belum diterima (hilang di jalan). Mengganti PT atau Tahap mengosongkan item yang sudah dicentang." },
            { f: <b>Disposisi</b>, wajib: "Ya", ket: "Klaim ke ekspedisi, Klaim ke pemasok, atau Dibebankan. Menentukan akun debit jurnal (lihat 1.3). Kotak informasi di atas form ikut menunjukkan akun yang akan dipakai." },
            { f: <b>Tanggal</b>, wajib: "Ya", ket: "Tanggal kejadian, biasanya tanggal berita acara. Tidak boleh lebih dari hari ini (WITA). Menjadi tanggal jurnal, kecuali periode akuntansinya sudah ditutup (lihat 6.3)." },
            { f: <b>Alasan</b>, wajib: "Ya", ket: "Minimal 10, maksimal 500 karakter. Tulis kronologi singkat dan nomor berita acara. Alasan ikut tertulis di keterangan jurnal." },
          ]}
        />
        <P>Tabel item menampilkan baris DO/surat jalan PT itu yang masih punya sisa:</P>
        <DocTable dense
          columns={[{ key: "k", label: "Kolom", width: 160 }, { key: "ket", label: "Keterangan" }]}
          rows={[
            { k: <b>DO / Surat jalan</b>, ket: "Nomor dokumen sumber." },
            { k: <b>PO, Barang</b>, ket: "PO asal barang dan kode · nama barang. Hanya baris yang terhubung ke item PO yang muncul." },
            { k: <b>Kirim</b>, ket: "Tahap DO: qty di DO. Tahap surat jalan: qty di surat jalan." },
            { k: <b>Terima</b>, ket: "Tahap DO: qty yang sudah dimuat ke surat jalan. Tahap surat jalan: qty yang sudah diterima gudang." },
            { k: <b>Bisa ditutup</b>, ket: "Kirim − Terima − qty yang sudah/sedang ditutup dokumen lain. Batas maksimal Qty tutup." },
            { k: <b>Qty tutup</b>, ket: "Aktif setelah baris dicentang; terisi otomatis sebesar Bisa ditutup. Boleh diturunkan, boleh desimal, tidak boleh lebih dari Bisa ditutup." },
            { k: <b>DPP</b>, ket: "Perkiraan nilai = Qty tutup × harga DPP per unit (lihat 6.1)." },
            { k: <b>Mode</b>, ket: "Utang saat DO (PO cara baru) atau Cara lama (lihat 1.4)." },
          ]}
        />
        <Callout type="rule" title="Batasan item">
          Satu dokumen hanya untuk <b>satu pemasok</b>, satu PT, dan satu tahap; maksimal 100 item. Kalau item yang dicentang berasal dari
          lebih dari satu pemasok, keterangan di bawah tabel memberi peringatan dan dokumen tidak bisa disimpan; buat satu dokumen per pemasok.
          Daftar menampilkan paling banyak 300 baris terbaru.
        </Callout>

        <SubTitle id="form-detail">4.3 Jendela detail</SubTitle>
        <DocTable dense
          columns={[{ key: "b", label: "Bagian / tombol", width: 200 }, { key: "ket", label: "Keterangan" }]}
          rows={[
            { b: <b>Kepala dokumen</b>, ket: "PT, pemasok, tahap, disposisi, tanggal, total DPP, alasan, dan catatan terakhir (alasan tolak/batal)." },
            { b: <b>Tabel item</b>, ket: "Barang yang ditutup beserta qty, DPP, dan mode. Setelah disetujui, DPP item PO cara baru mengikuti hasil hitung ulang." },
            { b: <b>Lampiran (berita acara)</b>, ket: "Tautan file yang sudah diunggah. Tombol Unggah tampil saat status Draft/Diajukan bagi pengguna dengan hak tambah/ubah. Format PDF, JPG, JPEG, PNG; maksimal 10 file per dokumen. File yang sudah diunggah tidak bisa dihapus dari layar ini." },
            { b: <b>Riwayat</b>, ket: "Setiap aksi (CREATE, ATTACH, SUBMIT, APPROVE, REJECT, CANCEL) beserta waktu, pengguna, dan alasan." },
            { b: <><Ui>Ajukan</Ui></>, ket: "Status Draft, hak tambah/ubah. Gagal bila belum ada lampiran." },
            { b: <><Ui>Setujui</Ui> / <Ui>Tolak</Ui></>, ket: "Status Diajukan, usertype penyetuju, dan bukan pembuat/pengaju dokumen ini." },
            { b: <><Ui>Batalkan</Ui></>, ket: "Status Draft atau Diajukan, hak tambah/ubah." },
          ]}
        />
        <Callout type="info" title="Draft tidak bisa diubah dari layar">
          Layar belum menyediakan tombol ubah draft. Kalau isi draft salah (item, qty, disposisi, tanggal), batalkan draft lalu buat yang baru.
          Qty yang ditahan draft yang dibatalkan langsung tersedia lagi.
        </Callout>
      </DocSection>

      <DocSection id="entry" number="5" title="Cara entry data"
        intro="Langkah lengkap dari selisih diketahui sampai jurnal terbentuk.">
        <SubTitle id="entry-siapkan">5.1 Sebelum membuat dokumen</SubTitle>
        <Steps steps={[
          { title: "Pastikan barang memang tidak akan datang", body: <>Konfirmasi ke pemasok atau ekspedisi. Kalau barang hanya terlambat, <b>jangan</b> ditutup. Kalau sebagian barang masih bisa diterima, catat dulu penerimaannya di <Ui>Penerimaan Barang</Ui> supaya sisa yang ditutup benar.</> },
          { title: "Buat berita acara", body: "Berita acara kehilangan/kekurangan yang ditandatangani pihak terkait (sopir/ekspedisi, pemasok, atau petugas gudang). Sebutkan nomor DO/surat jalan, barang, qty, dan kronologi. Scan atau foto dalam format PDF/JPG/PNG." },
        ]} />

        <SubTitle id="entry-buat">5.2 Pembuat (gudang/logistik)</SubTitle>
        <Steps steps={[
          { title: "Buka menu dan klik Buat", body: <>Buka <Ui>Warehouse › Tutup Selisih Kirim</Ui>, klik <Ui>Buat</Ui>.</> },
          { title: "Isi kepala dokumen", body: <>Pilih <b>PT</b>, <b>Tahap</b>, dan <b>Disposisi</b>. Isi <b>Tanggal</b> sesuai berita acara dan <b>Alasan</b> (minimal 10 karakter), misalnya: <i>"2 ban hilang dalam perjalanan Balikpapan–site, BA No. 012/LOG/I/2027, ekspedisi bersedia ganti."</i></> },
          { title: "Pilih item", body: <>Centang baris DO/surat jalan yang bersangkutan. Sesuaikan <b>Qty tutup</b> bila yang ditutup hanya sebagian dari <b>Bisa ditutup</b>. Periksa ringkasan di bawah tabel: jumlah item dan perkiraan DPP.</> },
          { title: "Simpan draft", body: <>Klik <Ui>Simpan draft</Ui>. Jendela detail dokumen baru terbuka otomatis.</> },
          { title: "Unggah berita acara", body: <>Di jendela detail, klik <Ui>Unggah</Ui> pada bagian Lampiran, pilih file berita acara (boleh beberapa sekaligus).</> },
          { title: "Ajukan", body: <>Klik <Ui>Ajukan</Ui>. Status menjadi <b>Diajukan</b>. Beri tahu penyetuju.</> },
        ]} />

        <SubTitle id="entry-setuju">5.3 Penyetuju (keuangan/akunting)</SubTitle>
        <Steps steps={[
          { title: "Buka dokumen", body: <>Saring daftar dengan status <b>Diajukan</b>, klik baris dokumen.</> },
          { title: "Periksa", body: <>Cocokkan item, qty, dan nilai dengan berita acara. Pastikan <b>disposisi</b> sesuai isi berita acara: kalau ada pihak yang bersedia mengganti, pilihannya klaim, bukan beban. Pastikan tanggal benar.</> },
          { title: "Putuskan", body: <>Klik <Ui>Setujui</Ui> bila benar. Kalau ada yang salah, klik <Ui>Tolak</Ui> dan tulis alasannya; pembuat membuat dokumen baru yang sudah diperbaiki.</> },
        ]} />

        <SubTitle id="entry-akuntan">5.4 Akuntan (mkgkeu)</SubTitle>
        <P>
          Setelah disetujui, jurnal muncul di mkgkeu dengan keterangan
          <i> "Tutup selisih kirim SCL-… (disposisi): alasan"</i>. Tergantung pengaturan persetujuan integrasi hutang (AP) di mkgkeu, jurnal langsung ter-post atau menunggu diperiksa dan di-post akuntan, sama seperti jurnal integrasi pembelian lainnya. Untuk disposisi klaim,
          catat piutang 11023 sebagai tagihan yang harus ditindaklanjuti.
        </P>
      </DocSection>
    </>
  );
}
