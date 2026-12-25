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
        <P>Ada lima jenis. Pilih jenis berdasarkan <b>siapa yang menagih</b> dan <b>apa yang ditagih</b>.</P>
        <DocTable
          columns={[
            { key: "jenis", label: "Jenis", width: 170 },
            { key: "kapan", label: "Dipakai untuk" },
            { key: "lawan", label: "Penagih", width: 120 },
            { key: "lampiran", label: "Lampiran wajib", width: 190 },
            { key: "akun", label: "Akun hutang (default)", width: 190 },
          ]}
          rows={[
            { jenis: <b>Pembelian (PO)</b>, kapan: "Invoice dari pemasok atas PO yang sudah di-close. Contoh: invoice oli, sparepart, ban yang dipesan lewat PO.", lawan: "Pemasok", lampiran: "Scan invoice", akun: "Mengikuti kategori pemasok (lihat bagian 6.3)" },
            { jenis: <b>Sewa Dump Truck</b>, kapan: "Tagihan sewa dump truck milik pihak luar, biasanya per jam atau per ritase.", lawan: "Mitra", lampiran: "Scan invoice + rekap timesheet", akun: "21006 Utang Sewa DT" },
            { jenis: <b>Sewa Alat Berat</b>, kapan: "Tagihan sewa excavator, dozer, grader, dan alat berat lain milik pihak luar.", lawan: "Mitra", lampiran: "Scan invoice + rekap timesheet", akun: "21007 Utang Sewa Alat" },
            { jenis: <b>Sewa Kendaraan</b>, kapan: "Tagihan sewa kendaraan (LV, bus, dan sejenisnya) milik pihak luar.", lawan: "Mitra", lampiran: "Scan invoice + rekap timesheet", akun: "21008 Utang Sewa Kendaraan" },
            { jenis: <b>Hutang Lain-lain</b>, kapan: "Tagihan lain yang tidak lewat PO dan bukan sewa unit. Contoh: sewa gudang, jasa pihak ketiga.", lawan: "Mitra", lampiran: "Scan invoice / dokumen tagihan", akun: "21018 Utang Pihak Ke-3" },
          ]}
        />
        <Callout type="info" title="Pemasok atau mitra?">
          <b>Pemasok</b> adalah data di <Ui>Master › Pemasok</Ui>, dipakai untuk pembelian lewat PO.
          <b> Mitra</b> adalah data di <Ui>Master › Mitra Bisnis</Ui>, dipakai untuk pemilik alat dan kreditur lain.
          Jenis Pembelian (PO) selalu memakai pemasok. Empat jenis lainnya selalu memakai mitra.
        </Callout>

        <SubTitle id="ringkasan-beda">1.2 Perbedaan utama Pembelian (PO) dan jenis mitra</SubTitle>
        <DocTable
          columns={[
            { key: "hal", label: "Hal", width: 200 },
            { key: "po", label: "Pembelian (PO)" },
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
