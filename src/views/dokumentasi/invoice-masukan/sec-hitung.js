"use client";

import { Callout, DocSection, DocTable, Journal, P, SubTitle } from "../components";

export default function SecHitung() {
  return (
    <DocSection id="hitung" number="6" title="Perhitungan dan akun"
      intro="Semua angka dihitung server dalam rupiah penuh (dibulatkan ke rupiah terdekat). Bagian ini menjelaskan dari mana angka di panel kanan form berasal dan jurnal apa yang terbentuk.">

      <SubTitle id="hitung-rumus">6.1 Rumus</SubTitle>
      <DocTable dense maxWidth={860}
        columns={[{ key: "nama", label: "Angka", width: 220 }, { key: "rumus", label: "Cara hitung" }]}
        rows={[
          { nama: <b>Subtotal</b>, rumus: "Jumlah (qty × harga) semua baris. Untuk PO: jumlah baris yang dicentang." },
          { nama: <b>PPN</b>, rumus: "Jumlah subtotal baris yang Kena PPN × tarif PPN, dibulatkan. Bila diisi \"PPN sesuai faktur pajak\", angka itu yang dipakai (selisih maks Rp1.000)." },
          { nama: <b>Total tagihan</b>, rumus: "Subtotal + PPN. Angka ini yang biasanya tertulis sebagai total di invoice." },
          { nama: <b>PPh dipotong</b>, rumus: "Jumlah subtotal baris yang Kena PPh × tarif PPh, dibulatkan. PPh dihitung dari nilai sebelum PPN." },
          { nama: <b>Netto dibayar</b>, rumus: "Total tagihan − PPh dipotong. Harus lebih dari 0. Inilah yang ditransfer ke penagih." },
        ]}
      />
      <Callout type="info" title="Kenapa yang dibayar lebih kecil dari invoice?">
        PPh 23, PPh 4(2), dan PPh 21 adalah pajak milik penagih yang <b>wajib dipotong</b> oleh perusahaan kita saat membayar,
        lalu disetor ke negara atas nama penagih. Jadi kita membayar netto ke mitra, dan sisanya (PPh) menjadi utang pajak
        perusahaan sampai disetor. Bukti potongnya nanti diberikan ke mitra.
      </Callout>

      <SubTitle id="hitung-pajak">6.2 Tarif pajak</SubTitle>
      <DocTable dense maxWidth={860}
        columns={[{ key: "pajak", label: "Pajak", width: 180 }, { key: "tarif", label: "Tarif", width: 170 }, { key: "pakai", label: "Biasanya untuk" }]}
        rows={[
          { pajak: "PPN", tarif: "11% (bisa diubah)", pakai: "Penagih berstatus PKP. Mitra non-PKP tidak boleh dikenai PPN." },
          { pajak: "PPh 23", tarif: "2% tetap; 4% bila tanpa NPWP/NIK valid", pakai: "Sewa alat berat, dump truck, kendaraan; jasa teknik dan jasa lain." },
          { pajak: "PPh 4(2)", tarif: "Diisi 0,1–25%", pakai: "Sewa tanah/bangunan (10%), jasa konstruksi (sesuai kualifikasi)." },
          { pajak: "PPh 21", tarif: "Diisi 0,1–30%", pakai: "Penagih perseorangan bukan pengusaha, misalnya tenaga ahli lepas." },
        ]}
      />

      <SubTitle id="hitung-akun-po">6.3 Akun hutang faktur PO (kategori pemasok)</SubTitle>
      <P>
        Untuk PT MKG dan MTK, akun hutang faktur PO ditentukan oleh <b>kategori</b> di <b>Master › Pemasok</b>. Kapan akun ini dipakai
        tergantung cara pencatatan PO-nya:
      </P>
      <DocTable dense maxWidth={1000}
        columns={[{ key: "cara", label: "Cara pencatatan PO", width: 220 }, { key: "kapan", label: "Kapan jurnal hutang pemasok terbentuk" }]}
        rows={[
          { cara: <b>Cara lama (utang saat PO close)</b>, kapan: "Saat PO di-close. Invoice Masukan tidak membuat jurnal. Pastikan kategori pemasok benar sebelum PO di-close." },
          { cara: <b>Cara baru (utang saat DO)</b>, kapan: "Saat DO dibuat, nilai barang dicatat sebagai 21022 Utang Belum Ditagih (atau menutup 11026 Uang Muka Pembelian bila sudah dibayar). Saat Invoice Masukan disetujui, Utang Belum Ditagih dipindah ke akun hutang kategori pemasok. Pastikan kategori pemasok benar sebelum invoice disetujui." },
        ]}
      />
      <DocTable dense maxWidth={700}
        columns={[{ key: "kat", label: "Kategori pemasok", width: 220 }, { key: "akun", label: "Akun hutang" }]}
        rows={[
          { kat: "Sparepart (default)", akun: "21002 Utang Sparepart" },
          { kat: "Fuel", akun: "21003 Utang Solar" },
          { kat: "Konsumsi", akun: "21004 Utang Konsumsi" },
          { kat: "Perlengkapan", akun: "21001 Utang Usaha" },
          { kat: "Lainnya", akun: "21001 Utang Usaha" },
        ]}
      />
      <Callout type="warning">
        Mengubah kategori pemasok tidak mengubah jurnal yang sudah terbentuk. Kategori baru hanya berlaku untuk jurnal sesudahnya
        (PO cara lama: PO yang di-close sesudahnya; PO cara baru: Invoice Masukan yang disetujui sesudahnya).
        Saat dibayar, sistem mengurangi akun hutang yang sama dengan jurnal fakturnya.
      </Callout>
      <P>Bentuk jurnal saat Invoice Masukan <b>PO cara baru</b> disetujui (kredit, PT MKG):</P>
      <Journal fullWidth lines={[
        ["21022 Utang Belum Ditagih (nilai barang dengan harga PO)", "DPP PO", ""],
        ["11040 Persediaan — selisih harga (bila invoice lebih mahal; lebih murah = kredit)", "selisih", ""],
        ["11033 PPN Masukan (ada no faktur pajak) / 11030 PPN Masukan Pending", "PPN", ""],
        ["Akun hutang kategori pemasok (mis. 21002 Utang Sparepart)", "", "total invoice"],
        ["Akun hutang kategori pemasok — potong uang muka (bila ada DP)", "DP", ""],
        ["11026 Uang Muka Pembelian", "", "DP"],
      ]} note="Untuk PT MTK, PPN Masukan yang sudah ada faktur pajaknya memakai 11036. Bila PPh dipotong, ada baris kredit Utang PPh." />

      <SubTitle id="hitung-akun-mitra">6.4 Jurnal invoice mitra</SubTitle>
      <P>
        Saat invoice mitra disetujui, mkgkeu membuat jurnal berstatus Disetujui (belum posted). Bentuknya:
      </P>
      <DocTable dense maxWidth={860}
        columns={[{ key: "sisi", label: "Sisi", width: 80 }, { key: "akun", label: "Akun", width: 330 }, { key: "nilai", label: "Nilai" }]}
        rows={[
          { sisi: "Debit", akun: "Akun debit tiap baris (mis. 51109 Beban Sewa Peralatan)", nilai: "Subtotal baris. Satu baris jurnal per unit, jadi beban bisa dilacak per unit." },
          { sisi: "Debit", akun: "PPN Masukan: 11033 (MKG) / 11036 (MTK)", nilai: "PPN, bila no faktur pajak sudah diisi." },
          { sisi: "Debit", akun: "11030 PPN Masukan - Pending", nilai: "PPN, bila no faktur pajak belum diisi." },
          { sisi: "Kredit", akun: "21013 Utang PPh 23 / 21012 Utang PPh 21 / akun PPh 4(2)", nilai: "PPh dipotong." },
          { sisi: "Kredit", akun: "Akun hutang di header (mis. 21006 Utang Sewa DT)", nilai: "Netto dibayar." },
        ]}
      />
      <Callout type="warning" title="PPh 4(2) perlu diatur dulu">
        PPh 4(2) tidak punya akun bawaan. Akuntan perlu memetakan akun Utang PPh 4(2) di mkgkeu. Sebelum dipetakan, jurnal invoice ber-PPh 4(2)
        tertahan di halaman Integrasi mkgkeu dengan status perlu mapping; invoice di mkgapp tetap Disetujui.
      </Callout>
      <P>
        Invoice jenis <b>Pengajuan Dana</b> memakai bentuk jurnal yang sama, dengan lawan pemasok: debit akun tiap baris (dari item PD),
        PPN Masukan, kredit Utang PPh bila dipotong, dan kredit akun hutang di header (kategori pemasok, atau 21018 Utang Pihak Ke-3).
        Jurnal ini terbentuk saat invoice disetujui; saat PD diverifikasi tidak ada jurnal untuk item kredit ke pemasok.
      </P>
      <Journal title="Jurnal saat faktur mitra dibayar"
        lines={[
          ["Akun hutang (mis. 21006 Utang Sewa DT)", "netto", ""],
          ["Kas / Bank sumber dana", "", "netto"],
        ]}
        note="Pembayaran dicatat dari Orders Payments, penerima Mitra." />
    </DocSection>
  );
}
