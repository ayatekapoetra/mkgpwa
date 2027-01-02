"use client";

import { Bullets, Calc, CaseCard, DocSection, P } from "../components";

export function SecKasus() {
  return (
    <DocSection id="kasus" number="7" title="Contoh kasus" intro="Nama tangki, unit, mitra, dan angka di bawah ini rekaan.">
      <CaseCard id="kasus-1" number="1" title="Mencari hari mulai terjadinya selisih stok" tags={["Rekonsiliasi Sonding", "Mutasi Stok"]}
        situation="Opname TK-01 akhir Februari menunjukkan selisih -400 L. Admin ingin tahu kapan selisihnya mulai muncul.">
        <Bullets ordered items={["Buka tab Rekonsiliasi Sonding, tanggal 1 sampai 28 Februari, Tangki TK-01. Klik [[Terapkan]].", "Baca Rincian harian Sonding Tutup dari atas. Sampai 11 Februari selisihnya sekitar -10 L, lalu sejak 12 Februari sekitar -400 L. Jadi kejadiannya pada 12 Februari.", "Buka tab Mutasi Stok, tanggal 12 Februari saja, lalu cocokkan penerimaan, transfer, dan solar keluarnya dengan catatan lapangan.", "Klik kode TK-01 untuk membuka kartu stoknya, lalu telusuri transaksi hari itu. Langkahnya ada di [panduan Stok Solar](doc:fuel-stok#telusur)."]} />
      </CaseCard>

      <CaseCard id="kasus-2" number="2" title="Excavator terlihat boros karena rentangnya pendek" tags={["Efisiensi Unit"]}
        situation="EX-002 diisi 200 L setiap hari dan bekerja 10 jam per hari, jadi pemakaiannya 20 L/jam. Laporan untuk 1 sampai 3 Februari menunjukkan 30 L/jam.">
        <Calc rows={[
          ["3 hari: 600 L ÷ 20 jam (selisih HM pengisian pertama dan ketiga)", "30 L/jam"],
          ["28 hari: 5.600 L ÷ 270 jam", "20,74 L/jam", { bold: true }],
        ]} />
        <P>Tiga pengisian hanya mencakup dua selang jam kerja, tetapi solarnya dihitung tiga kali. Makin panjang rentangnya, makin kecil pengaruhnya. Ubah tanggalnya menjadi sebulan penuh sebelum menyimpulkan unitnya boros.</P>
      </CaseCard>

      <CaseCard id="kasus-3" number="3" title="Dua orang mendapat angka Solar Keluar yang berbeda" tags={["Cabang", "Terapkan"]}
        situation="Untuk Februari, admin mendapat 51.500 L sedangkan akuntan mendapat 78.000 L.">
        <Bullets items={["Samakan filter **Cabang**. Admin hanya punya izin satu cabang, sedangkan akuntan punya dua. Pilihan **Semua** mereka berarti hal yang berbeda.", "Bila masih berbeda, bandingkan jam **dibuat** di atas kartu. Transaksi yang dicatat di antara kedua jam itu hanya masuk ke laporan yang lebih baru.", "Pastikan keduanya membandingkan angka **Rentang dipilih**, bukan MTD."]} />
      </CaseCard>

      <CaseCard id="kasus-4" number="4" title="Mencocokkan pinjaman dengan mitra di akhir bulan" tags={["Utang/Piutang Mitra"]}
        situation="MITRA-A mengirim daftar: selama Februari mereka menerima 5.000 L dan memberi 2.000 L.">
        <Bullets items={["Buka tab Utang/Piutang Mitra, tanggal 1 sampai 28 Februari, Mitra MITRA-A.", "Laporan harus menunjukkan Terima 2.000 L, Supply 5.000 L, dan Bersih 3.000 L, dengan posisi Piutang.", "Bila berbeda, cocokkan Rincian transaksi mitra dengan daftar mereka satu per satu. Klik nama mitra untuk membuka transfernya.", "Transfer 1 Maret pukul 03.00 masih masuk 28 Februari di laporan ini. Di daftar mitra bisa tertulis 1 Maret."]} />
      </CaseCard>

      <CaseCard id="kasus-5" number="5" title="Dump truck tidak punya nilai efektivitas" tags={["Efisiensi Unit", "Fuel Rate"]}
        situation="Kolom Standar dan Efektivitas DT-102 berisi tanda —, padahal solarnya tercatat 1.200 L.">
        <Bullets items={["Lihat kolom Ritase. Bila 0, ritasenya belum dicatat, sehingga tidak ada pembandingnya.", "Bila ritasenya ada, standarnya yang belum diisi. Buka [Master Fuel](doc:fuel-master), tab Fuel Rate, lalu isi **Liter/ritase** untuk model yang tertulis di kolom Model. Pastikan statusnya aktif.", "Muat ulang laporannya. Standar yang baru langsung dipakai, termasuk untuk bulan yang sudah lewat."]} />
      </CaseCard>
    </DocSection>
  );
}
