"use client";

import { Bullets, Callout, DocSection, DocTable, P, SubTitle, Ui } from "../components";

export default function SecRingkasan() {
  return (
    <>
      <DocSection id="ringkasan" number="1" title="Apa itu Invoice Masukan"
        intro="Invoice Masukan adalah tempat mencatat tagihan (invoice) yang kita terima dari pihak luar: pemasok barang, pemilik alat yang menyewakan unitnya, atau pihak lain yang kita berutang kepadanya. Dulu menu ini bernama Invoice Eksternal.">
        <P>
          Menu ada di <Ui>Chasier › Invoice Masukan</Ui> (alamat <code>/invoice-eksternal</code>). Setiap invoice yang dicatat
          diperiksa oleh orang kedua sebelum berlaku. Setelah disetujui, invoice itu menjadi dasar pembayaran di
          <Ui>Orders Payments</Ui> dan tercatat di buku bantu hutang di aplikasi akuntansi (mkgkeu).
        </P>

        <SubTitle id="ringkasan-jenis">1.1 Jenis invoice</SubTitle>
        <P>Ada enam jenis. Pilih jenis berdasarkan <b>siapa yang menagih</b> dan <b>apa yang ditagih</b>.</P>
        <DocTable
          columns={[
            { key: "jenis", label: "Jenis", width: 170 },
            { key: "kapan", label: "Dipakai untuk" },
            { key: "lawan", label: "Penagih", width: 120 },
            { key: "lampiran", label: "Lampiran wajib", width: 190 },
            { key: "akun", label: "Akun hutang (default)", width: 190 },
          ]}
          rows={[
            { jenis: <b>Purchase Order</b>, kapan: "Invoice dari pemasok atas PO yang sudah di-close. Contoh: invoice oli, sparepart, ban yang dipesan lewat PO.", lawan: "Pemasok", lampiran: "Scan invoice", akun: "Mengikuti kategori pemasok (lihat bagian 6.3)" },
            { jenis: <b>Pengajuan Dana</b>, kapan: "Invoice resmi dari pemasok atas Pengajuan Dana (PD) bermetode Kredit yang sudah diverifikasi. Contoh: pembelian APD atau jasa servis lewat PD yang dibayar belakangan.", lawan: "Pemasok", lampiran: "Scan invoice", akun: "Mengikuti kategori pemasok; tanpa kategori 21018 Utang Pihak Ke-3 (lihat 1.4)" },
            { jenis: <b>Sewa Dump Truck</b>, kapan: "Tagihan sewa dump truck milik pihak luar, biasanya per jam atau per ritase.", lawan: "Mitra", lampiran: "Scan invoice + rekap timesheet", akun: "21006 Utang Sewa DT" },
            { jenis: <b>Sewa Alat Berat</b>, kapan: "Tagihan sewa excavator, dozer, grader, dan alat berat lain milik pihak luar.", lawan: "Mitra", lampiran: "Scan invoice + rekap timesheet", akun: "21007 Utang Sewa Alat" },
            { jenis: <b>Sewa Kendaraan</b>, kapan: "Tagihan sewa kendaraan (LV, bus, dan sejenisnya) milik pihak luar.", lawan: "Mitra", lampiran: "Scan invoice + rekap timesheet", akun: "21008 Utang Sewa Kendaraan" },
            { jenis: <b>Hutang Lain-lain</b>, kapan: "Tagihan lain yang tidak lewat PO dan bukan sewa unit. Contoh: sewa gudang, jasa pihak ketiga.", lawan: "Mitra", lampiran: "Scan invoice / dokumen tagihan", akun: "21018 Utang Pihak Ke-3" },
          ]}
        />
        <Callout type="info" title="Pemasok atau mitra?">
          <b>Pemasok</b> adalah data di <Ui>Master › Pemasok</Ui>, dipakai untuk pembelian lewat PO.
          <b> Mitra</b> adalah data di <Ui>Master › Mitra Bisnis</Ui>, dipakai untuk pemilik alat dan kreditur lain.
          Jenis Purchase Order dan Pengajuan Dana selalu memakai pemasok. Empat jenis lainnya selalu memakai mitra.
        </Callout>

        <SubTitle id="ringkasan-beda">1.2 Perbedaan utama Purchase Order dan jenis mitra</SubTitle>
        <DocTable
          columns={[
            { key: "hal", label: "Hal", width: 200 },
            { key: "po", label: "Purchase Order" },
            { key: "mitra", label: "Sewa / Hutang Lain-lain (mitra)" },
          ]}
          rows={[
            { hal: "Asal data", po: "Dari PO yang sudah di-close. PT, cabang, pemasok, dan item terisi otomatis.", mitra: "Diketik sesuai invoice mitra: akun, unit, qty, harga per baris." },
            { hal: "Baris tagihan", po: "Dipilih dari item PO. Qty dan harga boleh diubah dalam batas.", mitra: "Bebas, satu baris per unit atau per jenis tagihan." },
            { hal: "Saat disetujui", po: "Melengkapi faktur PO yang sudah ada (no invoice, tanggal, jatuh tempo). Tidak membuat faktur baru. Pada PO cara baru (utang saat DO), nilai faktur juga disesuaikan dengan tagihan.", mitra: "Membuat faktur pembelian baru (kode …MTR…) yang siap dibayar." },
            { hal: "Jurnal akuntansi", po: <><b>PO cara lama:</b> tidak ada jurnal baru, hutang sudah dijurnal saat PO di-close. <b>PO cara baru:</b> jurnal hutang sudah terbentuk sebagian saat DO (Utang Belum Ditagih); saat invoice disetujui, mkgkeu membuat jurnal yang memindahkannya ke akun hutang pemasok (lihat 3.2 dan 6.3).</>, mitra: "Membuat jurnal hutang di mkgkeu (beban, PPN, PPh, hutang)." },
            { hal: "PPh", po: "Biasanya tidak ada (Tanpa PPh).", mitra: "Sering ada: PPh 23, PPh 4(2), atau PPh 21." },
          ]}
        />
        <Callout type="info" title="PO cara lama dan PO cara baru">
          Pengakuan utang saat DO berlaku otomatis untuk PO PT MKG dan MTK yang <b>di-close mulai 1 Januari 2027</b>. PO yang di-close
          sebelumnya tetap memakai cara lama sampai selesai. Jadi untuk sementara ada dua macam PO. <b>PO cara lama</b>: hutang dijurnal saat PO di-close. <b>PO cara baru</b>: saat PO di-close belum ada jurnal;
          hutang diakui saat pemasok menyerahkan barang (Delivery Order) sebagai <b>Utang Belum Ditagih</b>, lalu menjadi hutang pemasok saat
          Invoice Masukan disetujui. Form Invoice Masukan untuk PO cara baru menampilkan kotak <Ui>Jurnal saat disetujui (utang diakui saat DO)</Ui>,
          dan detail Faktur Pembelian-nya menampilkan panel <Ui>Utang diakui saat DO</Ui>.
        </Callout>

        <SubTitle id="ringkasan-jenis-mitra">1.3 Perbedaan Sewa Dump Truck, Sewa Alat Berat, Sewa Kendaraan, dan Hutang Lain-lain</SubTitle>
        <P>
          Tiga jenis <b>Sewa</b> punya aturan yang sama. Yang membedakan hanya akun yang terisi otomatis, sehingga utangnya
          tercatat di buku hutang yang berbeda. <b>Hutang Lain-lain</b> berbeda karena tidak terikat unit dan aturannya lebih longgar.
        </P>
        <DocTable
          maxWidth={1100}
          columns={[
            { key: "hal", label: "Hal", width: 170 },
            { key: "dt", label: "Sewa Dump Truck" },
            { key: "ab", label: "Sewa Alat Berat" },
            { key: "kd", label: "Sewa Kendaraan" },
            { key: "hl", label: "Hutang Lain-lain" },
          ]}
          rows={[
            { hal: <b>Dipakai untuk</b>, dt: "Sewa dump truck pihak luar, per jam atau per ritase", ab: "Sewa excavator, dozer, grader, dan alat berat lain", kd: "Sewa kendaraan (LV, bus, dan sejenisnya)", hl: "Tagihan tanpa PO yang bukan sewa unit (sewa gudang, jasa pihak ketiga)" },
            { hal: <b>Akun hutang (otomatis)</b>, dt: "21006 Utang Sewa Dump Truck", ab: "21007 Utang Sewa Alat Berat", kd: "21008 Utang Sewa Kendaraan", hl: "21018 Utang Pihak Ke-3" },
            { hal: <b>Akun debit / beban (otomatis)</b>, dt: "51109 Beban Sewa Peralatan", ab: "51109 Beban Sewa Peralatan", kd: "51110 Beban Sewa Kendaraan", hl: "Kosong, dipilih sendiri per baris sesuai jenis biaya" },
            { hal: <b>Mitra yang bisa dipilih</b>, dt: "Pemilik alat", ab: "Pemilik alat", kd: "Pemilik alat", hl: "Kreditur lain atau pemilik alat" },
            { hal: <b>Unit per baris</b>, dt: "Wajib", ab: "Wajib", kd: "Wajib", hl: "Opsional" },
            { hal: <b>Periode sewa</b>, dt: "Wajib, maks. 93 hari", ab: "Wajib, maks. 93 hari", kd: "Wajib, maks. 93 hari", hl: "Opsional" },
            { hal: <b>Lampiran wajib</b>, dt: "Scan invoice + rekap timesheet", ab: "Scan invoice + rekap timesheet", kd: "Scan invoice + rekap timesheet", hl: "Scan invoice" },
            { hal: <b>Alasan bila tidak memotong PPh</b>, dt: "Wajib bila mitra punya setelan PPh", ab: "Wajib bila mitra punya setelan PPh", kd: "Wajib bila mitra punya setelan PPh", hl: "Tidak diminta" },
          ]}
        />
        <Bullets items={[
          <>Untuk semua jenis, bila invoice ber-PPN, <b>faktur pajak</b> ikut diminta. Faktur pajak boleh menyusul dan tidak menghalangi pengajuan (lihat bagian 4.5).</>,
          <><b>Kategori mitra</b> diatur di <Ui>Master › Mitra Bisnis</Ui>. Bila kategorinya tidak cocok dengan jenis, muncul pesan &quot;Mitra bukan pemilik alat&quot; atau &quot;Mitra bukan kreditur lain atau pemilik alat&quot;.</>,
          <>Sewa Dump Truck dan Sewa Alat Berat dibebankan ke akun beban yang sama (51109), tetapi <b>utangnya dipisah</b> (21006 dan 21007). Dengan begitu saldo utang sewa DT dan sewa alat berat bisa dilihat sendiri-sendiri di buku bantu hutang mkgkeu.</>,
          <>Akun hutang dan akun debit hanya <b>terisi otomatis</b>, tetap bisa diganti di form. Bila diganti, utang dan beban tercatat di akun pilihan itu, bukan di akun bawaan jenisnya.</>,
        ]} />
        <Callout type="warning" title="Daftar unit tidak disaring per jenis">
          Pilihan <Ui>Unit</Ui> di baris tagihan menampilkan semua unit milik mitra itu (berstatus external, terdaftar di PT yang sama),
          apa pun jenis invoicenya. Sistem tidak mencegah dump truck dipilih di invoice Sewa Alat Berat. Pastikan jenis invoice sesuai
          unit yang ditagih.
        </Callout>
        <Callout type="tip" title="Cara cepat memilih jenis">
          Ada unit pihak luar yang disewa (ada timesheet jam, hari, atau rit)? Pilih jenis Sewa sesuai unitnya: dump truck → <b>Sewa Dump Truck</b>,
          alat berat → <b>Sewa Alat Berat</b>, kendaraan → <b>Sewa Kendaraan</b>. Tidak ada unit dan tidak lewat PO? Pilih <b>Hutang Lain-lain</b>.
          Barang dari PO? Pilih <b>Purchase Order</b>. Tagihan pemasok atas Pengajuan Dana bermetode Kredit? Pilih <b>Pengajuan Dana</b>.
        </Callout>

        <SubTitle id="ringkasan-pd">1.4 Jenis Pengajuan Dana (PD metode Kredit)</SubTitle>
        <P>
          Pengajuan Dana bermetode <b>Kredit</b> berarti barang atau jasa sudah diminta lewat PD, tetapi pemasok baru ditagih belakangan.
          Saat PD diverifikasi, sistem membuat faktur pembelian untuk pemasok itu, tetapi <b>utangnya belum diakui</b> dan faktur itu
          <b> belum bisa dibayar</b> kasir. Utang baru diakui setelah invoice resmi pemasok dicatat di Invoice Masukan jenis
          <b> Pengajuan Dana</b> dan disetujui.
        </P>
        <DocTable
          columns={[{ key: "hal", label: "Hal", width: 200 }, { key: "isi", label: "Jenis Pengajuan Dana" }]}
          rows={[
            { hal: <b>PD yang bisa dipilih</b>, isi: "PD yang sudah diverifikasi, item ke penerima Pemasok bermetode Kredit, faktur belum lunas, dan belum punya Invoice Masukan aktif. Metode Kredit hanya bisa dipilih untuk penerima Pemasok." },
            { hal: <b>Asal data</b>, isi: "PT, cabang, divisi, pemasok, dan rekening tujuan diambil dari PD dan tidak bisa diubah. Baris tagihan awal disalin dari item PD (baris PPN tidak ikut, karena PPN dihitung ulang)." },
            { hal: <b>Batas nilai</b>, isi: "Subtotal invoice (sebelum PPN) tidak boleh melebihi nilai PD. Bila lebih kecil, sistem hanya memberi peringatan; selisihnya tidak menjadi utang." },
            { hal: <b>Akun hutang</b>, isi: "Terisi otomatis dari kategori pemasok (sama seperti faktur PO, lihat 6.3). Pemasok tanpa kategori memakai 21018 Utang Pihak Ke-3. Bisa diganti di form." },
            { hal: <b>Data pajak pemasok</b>, isi: "Master pemasok tidak menyimpan NPWP/NIK, jadi jenis wajib pajak, NPWP, dan NIK pemasok diisi di invoice. Invoice ber-PPN dianggap dari pemasok PKP." },
            { hal: <b>Saat disetujui</b>, isi: "Faktur PD diperbarui sesuai invoice (no invoice, nilai, item, jatuh tempo) dan siap dibayar. mkgkeu membuat jurnal hutang (beban, PPN, PPh, hutang pemasok)." },
            { hal: <b>Pembayaran</b>, isi: "Kasir membayar faktur PD seperti biasa di Orders Payments. Faktur PD kredit yang belum punya invoice disetujui tidak muncul di daftar bayar." },
          ]}
        />
        <Callout type="warning" title="PD kredit lama">
          PD kredit yang diverifikasi <b>sebelum</b> jenis ini aktif sudah diakui utangnya saat Verify. PD seperti itu tidak muncul di pencarian
          Invoice Masukan dan tetap dibayar langsung lewat kasir seperti biasa.
        </Callout>
      </DocSection>

      <DocSection id="peran" number="2" title="Siapa melakukan apa"
        intro="Invoice Masukan memakai prinsip dua orang: yang membuat tidak boleh menyetujui invoice yang sama. Hak setiap user diatur di pengaturan menu (submenu Invoice Masukan).">
        <DocTable
          columns={[
            { key: "peran", label: "Peran", width: 200 },
            { key: "tugas", label: "Yang dikerjakan" },
            { key: "hak", label: "Hak menu yang dibutuhkan", width: 220 },
          ]}
          rows={[
            { peran: <b>Pembuat (staf finance / admin hutang)</b>, tugas: "Membuat draf, mengubah draf, mengunggah lampiran, mengajukan.", hak: "Lihat + Tambah, atau Lihat + Ubah" },
            { peran: <b>Penyetuju (supervisor / kepala keuangan)</b>, tugas: "Memeriksa invoice yang diajukan, lalu Setujui, Kembalikan ke draf, atau Tolak.", hak: "Lihat + Approve" },
            { peran: <b>Pembatal draf</b>, tugas: "Membatalkan invoice yang masih Draft.", hak: "Lihat + Hapus" },
            { peran: <b>Pembatal invoice disetujui</b>, tugas: "Membatalkan invoice yang sudah disetujui dan belum dibayar.", hak: "Lihat + Validasi" },
            { peran: <b>Kasir</b>, tugas: "Membayar faktur di Orders Payments.", hak: "Hak menu Orders Payments" },
            { peran: <b>Akuntan (mkgkeu)</b>, tugas: "Memeriksa dan mem-post jurnal dari integrasi, mencatat penerimaan faktur pajak.", hak: "Hak jurnal di mkgkeu" },
          ]}
        />
        <Callout type="rule" title="Aturan pembuat ≠ penyetuju (maker-checker)">
          User yang membuat atau mengajukan sebuah invoice tidak bisa menyetujui invoice itu. Tombol <Ui>Setujui</Ui> tidak muncul untuknya.
          Pengecualian: user bertipe <b>developer</b> dan <b>administrator</b> tetap boleh menyetujui. Saat itu dialog menampilkan
          peringatan, dan riwayat invoice mencatat bahwa persetujuan dilakukan oleh pembuat/pengaju (override).
        </Callout>
        <Bullets items={[
          <>Mengembalikan dan menolak invoice boleh dilakukan siapa saja yang punya hak Approve, termasuk pembuatnya sendiri.</>,
          <>Hanya PT yang sudah terhubung ke akuntansi yang bisa dipilih (saat ini MKG dan MTK).</>,
        ]} />
      </DocSection>
    </>
  );
}
