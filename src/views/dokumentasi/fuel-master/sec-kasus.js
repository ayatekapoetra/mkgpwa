"use client";

import { Bullets, Calc, CaseCard, DocSection } from "../components";

export function SecKasus() {
  return (
    <DocSection id="kasus" number="7" title="Contoh kasus" intro="Nama supplier, tangki, dan harga di bawah ini rekaan.">
      <CaseCard id="kasus-1" number="1" title="Supplier baru yang menagih ongkos angkut" tags={["Supplier", "Harga Periode"]}
        situation="PT Contoh Energi menawarkan solar Rp 10.000 per liter ditambah ongkos angkut Rp 500. Fakturnya memuat PPN, PBBKB, dan PPN jasa angkut.">
        <Bullets items={[
          "Di form supplier, centang PPN, PBBKB, OAT, dan PPN Jasa. Yang lain dibiarkan kosong.",
          "Di Simulasi harga, isi 10000, 500, dan 8000. Cocokkan totalnya dengan faktur.",
          "Di Harga Periode, isi harga dasar 10000 dan OAT 500.",
        ]} />
        <Calc rows={[["Harga dasar", "Rp 10.000"], ["PPN 11%", "Rp 1.100"], ["PBBKB 7,5%", "Rp 750"], ["PPN Jasa 11% × 500", "Rp 55"], ["OAT", "Rp 500"], ["Total per liter", "Rp 12.405", { bold: true }], ["Total 8.000 L", "Rp 99.240.000", { bold: true }]]} />
      </CaseCard>

      <CaseCard id="kasus-2" number="2" title="Harga naik di tengah bulan" tags={["Harga Periode"]}
        situation="Harga Rp 10.000 sudah diisi untuk 1 sampai 28 Februari. Supplier mengirim surat bahwa mulai 15 Februari harganya Rp 10.250.">
        <Bullets ordered items={[
          "Buka periode lama, klik ikon pensil, dan ubah Tanggal akhir menjadi 14/02/2027. Simpan.",
          "Klik [[+ Tambah Harga Periode]] dan isi 15/02/2027 sampai 28/02/2027 dengan harga dasar 10250.",
          "PO bertanggal 14 Februari memakai Rp 10.000, PO bertanggal 15 Februari memakai Rp 10.250.",
        ]} />
        <Bullets items={["Bila periode baru dibuat lebih dulu, sistem menolaknya karena tanggalnya bertabrakan dengan periode lama."]} />
      </CaseCard>

      <CaseCard id="kasus-3" number="3" title="Supplier sudah terdaftar di Master Pemasok" tags={["Supplier"]}
        situation="Admin mengetik nama supplier sebagai pemasok baru, lalu sistem menolak dengan pesan nama mirip.">
        <Bullets items={[
          "Pilih **Pilih pemasok yang sudah ada**, cari namanya, lalu centang kotak konfirmasi bila diminta.",
          "Isi **Tempo pembayaran** lagi walaupun sudah pernah diisi di Master Pemasok. Bila dikosongkan, tempo lamanya berubah menjadi 0 hari.",
          "Centang elemen harganya seperti supplier baru.",
        ]} />
      </CaseCard>

      <CaseCard id="kasus-4" number="4" title="Tangki silinder rebah dengan tabel ukur di Excel" tags={["Tangki"]}
        situation="TK-02 berkapasitas 20.000 L dan punya tabel ukur setiap 1 cm di berkas Excel.">
        <Bullets ordered items={[
          "Pilih metode **Tabel kalibrasi (cm → liter)**.",
          "Di Excel, blok dua kolom cm dan liter, lalu salin. Klik kotak [[Tempel dari Excel]] dan tempel.",
          "Baca jumlah titik yang masuk dan baris yang dilewati. Baris judul memang dilewati.",
          "Uji 80 cm dan tinggi penuhnya, lalu bandingkan dengan tabel aslinya.",
        ]} />
      </CaseCard>

      <CaseCard id="kasus-5" number="5" title="Tera tangki salah ketik" tags={["Tangki", "Sonding"]}
        situation="Tera TK-01 tersimpan 15, seharusnya 150. Sonding pertama 80 cm terbaca 1.200 L, padahal isinya 12.000 L.">
        <Bullets items={[
          "Perbaiki tera TK-01 di form tangki menjadi 150, lalu uji 80 cm. Hasilnya harus 12.000 L.",
          "Sonding yang sudah tersimpan tetap 1.200 L. Di layar [Sonding Tutup](doc:fuel-sonding), klik [[Ubah]] pada tangki itu, biarkan tingginya 80, isi alasan, lalu simpan. Liternya dihitung ulang dengan tera baru.",
          "Sonding yang sudah terkunci oleh transaksi hari berikutnya tidak bisa diubah. Koreksi stoknya lewat [Opname Solar](doc:fuel-opname).",
        ]} />
      </CaseCard>
    </DocSection>
  );
}
