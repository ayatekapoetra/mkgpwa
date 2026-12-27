"use client";

import { Bullets, Calc, CaseCard, Callout, DocSection, DocTable, Journal, Label, P, Ui } from "../components";

export default function SecKasus() {
  return (
    <DocSection id="kasus" number="7" title="Contoh kasus"
      intro="Nama perusahaan, mitra, nomor dokumen, dan angka di bawah ini fiktif, dibuat untuk latihan. Alurnya mengikuti cara kerja sistem yang sebenarnya.">

      <CaseCard id="kasus-1" number={1} title="Invoice pemasok sesuai PO" tags={["Purchase Order", "PPN"]}
        situation={<>PT MKG memesan 20 pail oli mesin dari <b>CV Sinar Pelumas</b> (kategori Sparepart) lewat PO 65042-2612015 seharga Rp400.000 per pail. Barang sudah diterima dan PO sudah di-close. Seminggu kemudian datang invoice no <b>SP/INV/1207</b> tanggal 10 Des 2026, TOP 30 hari, total Rp8.880.000 termasuk PPN.</>}>
        <Label>Yang diisi</Label>
        <Bullets items={[
          <>Jenis <b>Purchase Order</b>, cari <code>2612015</code>, pilih PO-nya.</>,
          <>No invoice pemasok <code>SP/INV/1207</code>, Tgl invoice 10/12/2026, TOP kosong (pemasok sudah 30 hari). Jatuh tempo muncul 09/01/2027.</>,
          <>Item oli tercentang, qty 20, harga 400.000. Kolom Selisih 0.</>,
          <>PPN: Dengan PPN 11%, no faktur pajak diisi. PPh: Tanpa PPh.</>,
        ]} />
        <Calc rows={[
          ["Subtotal (20 × 400.000)", "8.000.000"],
          ["PPN 11%", "880.000"],
          ["Total tagihan", "8.880.000", { bold: true }],
          ["PPh dipotong", "0"],
          ["Netto dibayar ke pemasok", "8.880.000", { bold: true }],
        ]} />
        <Label>Setelah disetujui</Label>
        <P>
          Faktur PO berganti kode menjadi <code>SP/INV/1207</code>, tanggal faktur 10/12/2026, jatuh tempo 09/01/2027. Tidak ada jurnal baru:
          hutang Rp8.880.000 sudah tercatat di <b>21002 Utang Sparepart</b> sejak PO di-close. Kasir membayar faktur ini seperti faktur PO biasa.
        </P>
        <Label>Bila PO ini memakai cara baru (utang saat DO)</Label>
        <P>Saat PO di-close tidak ada jurnal. Saat pemasok menyerahkan 20 pail lewat Delivery Order (belum dibayar), mkgkeu mencatat:</P>
        <Journal lines={[
          ["11021 Persediaan Dalam Perjalanan", "8.000.000", ""],
          ["21022 Utang Belum Ditagih", "", "8.000.000"],
        ]} />
        <P>Saat Invoice Masukan ini disetujui, mkgkeu membuat jurnal hutang pemasok (kotak <Ui>Jurnal saat disetujui</Ui> di form menampilkan bentuk yang sama):</P>
        <Journal lines={[
          ["21022 Utang Belum Ditagih", "8.000.000", ""],
          ["11033 PPN Masukan", "880.000", ""],
          ["21002 Utang Sparepart", "", "8.880.000"],
        ]} note="PPN masuk 11033 karena no faktur pajak diisi; tanpa no faktur pajak masuk 11030 PPN Masukan Pending." />
      </CaseCard>

      <CaseCard id="kasus-2" number={2} title="Harga di invoice beda dengan PO" tags={["Purchase Order", "Selisih"]}
        situation={<>Sama seperti kasus 1, tapi invoice CV Sinar Pelumas menulis harga <b>Rp405.000</b> per pail. Kata pemasok, harga naik sejak awal Desember.</>}>
        <Label>Yang terjadi di form</Label>
        <Bullets items={[
          <>Harga ditagih diubah menjadi 405.000. Kolom Selisih menunjukkan <b>+100.000</b> (20 × 5.000).</>,
          <>Karena selisih lebih dari Rp5, field <Ui>Alasan selisih harga *</Ui> wajib diisi, misalnya: &quot;Pemasok menaikkan harga per 1 Des 2026, PO dibuat dengan harga lama. Sudah dikonfirmasi purchasing.&quot;</>,
        ]} />
        <Label>Setelah disetujui</Label>
        <P>
          Selisih Rp100.000 hanya tercatat sebagai keterangan. Nilai faktur PO dan jurnalnya tetap Rp8.880.000. Kalau perusahaan setuju membayar
          harga baru, purchasing mengajukan <Ui>Koreksi Faktur</Ui> sebesar Rp100.000 + PPN Rp11.000. Kalau tidak setuju, pemasok diminta merevisi invoice
          dan Invoice Masukan dikembalikan ke draf.
        </P>
        <Label>Bila PO ini memakai cara baru (utang saat DO)</Label>
        <P>
          Alasan selisih tetap wajib dan penyetuju tetap memeriksanya. Bedanya, selisih <b>ikut dijurnal</b> dan nilai faktur PO disesuaikan menjadi
          nilai invoice (8.100.000 + PPN 891.000 = Rp8.991.000), jadi tidak perlu Koreksi Faktur. Kasir membayar Rp8.991.000.
        </P>
        <Journal lines={[
          ["21022 Utang Belum Ditagih (harga PO)", "8.000.000", ""],
          ["11040 Persediaan — selisih harga", "100.000", ""],
          ["11033 PPN Masukan", "891.000", ""],
          ["21002 Utang Sparepart", "", "8.991.000"],
        ]} />
        <P>Kalau perusahaan tidak setuju dengan harga baru, kembalikan invoice ke draf dan minta pemasok merevisi invoicenya, sama seperti cara lama.</P>
      </CaseCard>

      <CaseCard id="kasus-3" number={3} title="Pemasok hanya menagih sebagian item" tags={["Purchase Order"]}
        situation={<>PO berisi 3 item: ban 4 buah, oli 20 pail, filter 10 buah. Filter tidak jadi dikirim dan tidak ditagih. Invoice pemasok hanya berisi ban dan oli.</>}>
        <Bullets items={[
          <>Di tabel item, centang ban dan oli saja. Hilangkan centang filter.</>,
          <>Panel kanan hanya menghitung ban dan oli; cocokkan dengan total invoice.</>,
          <>Bila qty berbeda dari PO (misalnya hanya 18 pail oli), ubah <b>Qty ditagih</b> menjadi 18.</>,
        ]} />
        <Callout type="warning" title="Satu faktur PO, satu Invoice Masukan">
          Satu faktur PO hanya bisa punya satu Invoice Masukan yang aktif. Setelah invoice ban dan oli dicatat, PO itu tidak muncul lagi di pencarian.
          Kalau pemasok memecah tagihan satu PO menjadi dua invoice, koordinasikan dengan akuntan sebelum mencatat; jangan mengakalinya dengan
          membatalkan lalu membuat ulang.
        </Callout>
      </CaseCard>

      <CaseCard id="kasus-4" number={4} title="Sewa dump truck dengan PPh 23" tags={["Sewa Dump Truck", "PPN", "PPh 23"]}
        situation={<>Mitra <b>PT Karya Angkut Nusantara</b> (PKP, ber-NPWP) menyewakan dua dump truck ke PT MKG selama November 2026 dengan tarif Rp250.000 per jam. Invoice no <b>KAN/2611/045</b> tanggal 2 Des 2026. Timesheet: DT-EXT-01 bekerja 120 jam, DT-EXT-02 bekerja 100 jam. Faktur pajak sudah dilampirkan.</>}>
        <Label>Yang diisi</Label>
        <DocTable dense maxWidth={860}
          columns={[{ key: "f", label: "Field", width: 200 }, { key: "v", label: "Isi" }]}
          rows={[
            { f: "Jenis / PT / Divisi", v: "Sewa Dump Truck / MKG / Rental (otomatis)" },
            { f: "Mitra / Rekening", v: "PT Karya Angkut Nusantara / rekening yang tertulis di invoice" },
            { f: "No invoice / Tgl", v: "KAN/2611/045 / 02/12/2026" },
            { f: "Periode", v: "01/11/2026 s.d. 30/11/2026" },
            { f: "Akun hutang", v: "21006 Utang Sewa DT (otomatis)" },
            { f: "Baris 1", v: "51109 · DT-EXT-01 · Sewa DT November 2026 · JAM · 120 · 250.000" },
            { f: "Baris 2", v: "51109 · DT-EXT-02 · Sewa DT November 2026 · JAM · 100 · 250.000" },
            { f: "Pajak", v: "Dengan PPN 11%, no faktur pajak diisi · PPh 23 (2%)" },
          ]} />
        <Calc rows={[
          ["DT-EXT-01 (120 × 250.000)", "30.000.000"],
          ["DT-EXT-02 (100 × 250.000)", "25.000.000"],
          ["Subtotal", "55.000.000", { bold: true }],
          ["PPN 11%", "6.050.000"],
          ["Total tagihan", "61.050.000", { bold: true }],
          ["PPh 23 2% × 55.000.000", "− 1.100.000", { minus: true }],
          ["Netto dibayar ke mitra", "59.950.000", { bold: true }],
        ]} />
        <Journal title="Jurnal di mkgkeu setelah disetujui"
          lines={[
            ["51109 Beban Sewa Peralatan (DT-EXT-01)", "30.000.000", ""],
            ["51109 Beban Sewa Peralatan (DT-EXT-02)", "25.000.000", ""],
            ["11033 PPN Masukan", "6.050.000", ""],
            ["21013 Utang PPh 23", "", "1.100.000"],
            ["21006 Utang Sewa DT", "", "59.950.000"],
            ["Jumlah", "61.050.000", "61.050.000", true],
          ]} />
        <P>
          Kasir lalu membayar Rp59.950.000 ke rekening mitra di <Ui>Orders Payments</Ui> (penerima Mitra). PPh 23 Rp1.100.000 disetor perusahaan
          ke negara, dan bukti potongnya diberikan ke PT Karya Angkut Nusantara.
        </P>
      </CaseCard>

      <CaseCard id="kasus-5" number={5} title="Faktur pajak belum diterima" tags={["Sewa Dump Truck", "PPN Pending"]}
        situation={<>Sama dengan kasus 4, tapi mitra baru mengirim faktur pajak seminggu setelah invoice. Finance tidak mau menahan invoice.</>}>
        <Bullets ordered items={[
          <>Isi form seperti kasus 4 dengan <b>Dengan PPN</b>, tapi <b>No faktur pajak</b> dikosongkan. Form menampilkan peringatan faktur pajak belum diterima; invoice tetap bisa disimpan, diajukan, dan disetujui.</>,
          <>Saat disetujui, PPN Rp6.050.000 dijurnal ke <b>11030 PPN Masukan - Pending</b>, bukan 11033.</>,
          <>Seminggu kemudian faktur pajak datang. Finance membuka invoice dan mengunggah lampiran <b>Faktur pajak</b>.</>,
          <>Akuntan mencatat nomor faktur pajak di mkgkeu <Ui>Jurnal › Penerimaan Faktur Pajak</Ui>. PPN pindah dari 11030 ke 11033 PPN Masukan.</>,
        ]} />
      </CaseCard>

      <CaseCard id="kasus-6" number={6} title="Sewa gudang dari perorangan, PPh 4(2)" tags={["Hutang Lain-lain", "PPh 4(2)"]}
        situation={<>PT MKG menyewa gudang milik <b>Bapak Hendra Wijaya</b> (perorangan, bukan PKP, punya NPWP) untuk Desember 2026 sebesar Rp20.000.000. Bapak Hendra sudah terdaftar di Master › Mitra Bisnis lengkap dengan rekeningnya.</>}>
        <Label>Yang diisi</Label>
        <Bullets items={[
          <>Jenis <b>Hutang Lain-lain</b>, PT MKG, mitra Bapak Hendra Wijaya. Akun hutang 21018 Utang Pihak Ke-3.</>,
          <>Satu baris: akun debit <b>51138 Beban Sewa Tanah &amp; Bangunan</b>, unit dikosongkan, uraian &quot;Sewa gudang Desember 2026&quot;, satuan BULAN, qty 1, harga 20.000.000.</>,
          <>PPN: Tanpa PPN (mitra bukan PKP, pilihan PPN memang terkunci). PPh dipotong: <b>PPh 4(2)</b>, tarif 10.</>,
        ]} />
        <Calc rows={[
          ["Subtotal", "20.000.000"],
          ["PPN", "0"],
          ["Total tagihan", "20.000.000", { bold: true }],
          ["PPh 4(2) 10%", "− 2.000.000", { minus: true }],
          ["Netto dibayar ke mitra", "18.000.000", { bold: true }],
        ]} />
        <Journal title="Jurnal di mkgkeu"
          lines={[
            ["51138 Beban Sewa Tanah & Bangunan", "20.000.000", ""],
            ["Utang PPh 4(2) (akun hasil pemetaan akuntan)", "", "2.000.000"],
            ["21018 Utang Pihak Ke-3", "", "18.000.000"],
          ]}
          note="Bila akun PPh 4(2) belum dipetakan, jurnal tertahan di halaman Integrasi mkgkeu sampai akuntan mengaturnya." />
      </CaseCard>

      <CaseCard id="kasus-7" number={7} title="Invoice dikembalikan, lalu invoice dobel ditolak" tags={["Persetujuan"]}
        situation={<>Penyetuju memeriksa invoice kasus 4. Di rekap timesheet, DT-EXT-02 tercatat 96 jam, bukan 100.</>}>
        <Bullets ordered items={[
          <>Penyetuju menekan <Ui>Kembalikan</Ui> dengan alasan: &quot;Timesheet DT-EXT-02 hanya 96 jam, invoice tertulis 100. Mohon konfirmasi ke mitra.&quot;</>,
          <>Invoice kembali ke Draft. Pembuat menghubungi mitra; mitra mengakui salah hitung dan mengirim invoice revisi.</>,
          <>Pembuat mengubah qty baris 2 menjadi 96, mengganti scan invoice dengan versi revisi, lalu mengajukan lagi. Penyetuju menyetujui.</>,
        ]} />
        <P>
          Seminggu kemudian staf lain membuat draf baru untuk invoice yang sama karena tidak tahu invoice itu sudah dicatat. Bila nomor invoicenya sama,
          sistem langsung menolak saat disimpan dengan pesan nomor invoice sudah dipakai. Bila mitra mengirim ulang dengan nomor berbeda, draf bisa
          diajukan; penyetuju yang menemukan tagihan dobel ini menekan <Ui>Tolak</Ui> dengan alasan &quot;Tagihan dobel dengan KAN/2611/045 yang sudah disetujui&quot;.
        </P>
      </CaseCard>

      <CaseCard id="kasus-8" number={8} title="Membatalkan invoice yang sudah disetujui" tags={["Pembatalan"]}
        situation={<>Invoice kasus 4 sudah disetujui dan jurnalnya sudah di-post akuntan. Sebelum dibayar, mitra memberi tahu tarif yang benar Rp240.000 per jam, bukan Rp250.000.</>}>
        <Bullets ordered items={[
          <>Pastikan belum ada pembayaran untuk faktur ini di Orders Payments, termasuk yang masih pending.</>,
          <>User dengan hak Validasi membuka invoice, menekan <Ui>Batalkan</Ui>, alasan: &quot;Tarif salah, mitra menerbitkan invoice revisi dengan tarif 240.000/jam&quot;.</>,
          <>Faktur pembelian mitra dinonaktifkan. Di mkgkeu, karena jurnal sudah di-post, sistem membuat jurnal balik sehingga beban, PPN, PPh, dan hutang kembali nol.</>,
          <>Buat Invoice Masukan baru dari invoice revisi. Nomor invoice yang sama boleh dipakai lagi karena invoice lama sudah berstatus Dibatalkan.</>,
        ]} />
        <Callout type="info">
          Untuk invoice jenis Purchase Order, pembatalan tidak menghapus faktur PO. Faktur kembali ke kode, tanggal, dan jatuh tempo sebelum Invoice Masukan disetujui,
          lalu bisa dibuatkan Invoice Masukan yang baru.
        </Callout>
      </CaseCard>

      <CaseCard id="kasus-9" number={9} title="Invoice pemasok atas Pengajuan Dana kredit" tags={["Pengajuan Dana", "PPN"]}
        situation={<>Site TBM PT MKG mengajukan PD-2612015 untuk membeli 10 karton sarung tangan kerja dari <b>CV Aman Safety</b> (pemasok tanpa kategori) seharga Rp820.000 per karton + PPN, metode <b>Kredit</b>. PD sudah diverifikasi. Dua minggu kemudian datang invoice no <b>AS/INV/2612/044</b> tanggal 20 Des 2026, TOP 30 hari: 10 karton × Rp800.000 (pemasok memberi potongan), total Rp8.880.000 termasuk PPN.</>}>
        <Label>Sebelum invoice datang</Label>
        <P>
          Saat PD diverifikasi, faktur pembelian untuk CV Aman Safety terbentuk senilai Rp9.102.000 (8.200.000 + PPN 902.000), tetapi belum ada jurnal hutang
          dan faktur itu belum muncul di daftar bayar kasir.
        </P>
        <Label>Yang diisi</Label>
        <Bullets items={[
          <>Jenis <b>Pengajuan Dana</b>, klik kartu <code>PD-2612015</code>. PT, cabang, divisi, pemasok, dan rekening terisi dari PD. Akun hutang terisi <b>21018 Utang Pihak Ke-3</b> karena pemasok tanpa kategori.</>,
          <>No invoice pemasok <code>AS/INV/2612/044</code>, Tgl invoice 20/12/2026, TOP 30. Jatuh tempo muncul 19/01/2027.</>,
          <>Baris dari PD: 10 UNIT (PD: karton) × 820.000. Harga diubah menjadi <b>800.000</b> sesuai invoice. Muncul peringatan subtotal lebih kecil dari PD; itu wajar.</>,
          <>PPN: Dengan PPN 11%, no faktur pajak diisi. PPh: Tanpa PPh (pembelian barang). Data pajak pemasok boleh dikosongkan karena tidak memotong PPh.</>,
        ]} />
        <Calc rows={[
          ["Nilai PD (DPP, batas)", "8.200.000"],
          ["Subtotal (10 × 800.000)", "8.000.000"],
          ["PPN 11%", "880.000"],
          ["Total tagihan", "8.880.000", { bold: true }],
          ["Netto dibayar ke pemasok", "8.880.000", { bold: true }],
        ]} />
        <Label>Setelah disetujui</Label>
        <P>Faktur PD berganti kode menjadi <code>AS/INV/2612/044</code>, nilainya menjadi Rp8.880.000, jatuh tempo 19/01/2027, dan siap dibayar kasir. mkgkeu membuat jurnal:</P>
        <Journal lines={[
          ["Akun beban dari item PD (mis. 71101 Biaya Lainnya)", "8.000.000", ""],
          ["11033 PPN Masukan", "880.000", ""],
          ["21018 Utang Pihak Ke-3", "", "8.880.000"],
        ]} note="Selisih Rp200.000 dari nilai PD tidak menjadi utang. Bila invoice ternyata lebih besar dari PD, invoice ditolak sistem; revisi PD terlebih dahulu." />
      </CaseCard>
    </DocSection>
  );
}
