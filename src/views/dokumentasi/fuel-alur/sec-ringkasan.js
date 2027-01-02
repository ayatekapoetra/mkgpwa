"use client";

import Diagram from "../Diagram";
import { Callout, DocSection, DocTable, P, SubTitle } from "../components";
import { DIAGRAMS } from "./data";

export function SecRingkasan() {
  return (
    <DocSection id="ringkasan" number="1" title="Gambaran besar"
      intro="Fuel Management mencatat perjalanan solar: dipesan, diterima, disimpan di tangki, diisikan ke unit, lalu dicocokkan dengan isi tangki yang sebenarnya.">
      <SubTitle id="ringkasan-peta">1.1 Peta alur</SubTitle>
      <P>Semua layar berpusat pada satu hal, yaitu **stok tiap tangki**. Setiap transaksi menambah, mengurangi, atau memindahkan stok itu.</P>
      <Diagram data={DIAGRAMS.peta} />

      <SubTitle id="ringkasan-menu">1.2 Semua layar dan panduannya</SubTitle>
      <DocTable
        columns={[{ key: "menu", label: "Layar", width: 200 }, { key: "guna", label: "Dipakai untuk" }, { key: "kapan", label: "Kapan", width: 230 }]}
        rows={[
          { menu: "[Master](doc:fuel-master)", guna: "Supplier dan harga, tangki, transportir, alamat kirim, mitra, fuel rate, dan cabang.", kapan: "Persiapan awal dan saat ada perubahan" },
          { menu: "[Cabang](doc:fuel-cabang)", guna: "Memilih cabang kerja dan melihat ringkasannya.", kapan: "Sebelum mulai bekerja" },
          { menu: "[Purchase Order](doc:fuel-purchase-order)", guna: "Memesan solar ke supplier dan meminta persetujuan.", kapan: "Saat stok perlu diisi" },
          { menu: "[Penerimaan](doc:fuel-penerimaan)", guna: "Mencatat solar yang datang dan memverifikasinya.", kapan: "Setiap mobil tangki datang" },
          { menu: "[Solar Keluar](doc:fuel-solar-keluar)", guna: "Mencatat solar yang diisikan ke unit.", kapan: "Setiap mengisi unit" },
          { menu: "[Transfer](doc:fuel-transfer)", guna: "Memindahkan solar antar tangki atau pinjam-meminjam dengan mitra.", kapan: "Setiap ada perpindahan" },
          { menu: "[Stok Solar](doc:fuel-stok)", guna: "Melihat saldo dan kartu stok tangki, serta mengisi saldo awal.", kapan: "Kapan saja" },
          { menu: "[Sonding Tutup](doc:fuel-sonding)", guna: "Mencatat hasil ukur isi tangki setelah hari operasional selesai.", kapan: "Setiap pagi, mulai pukul 06.00" },
          { menu: "[Opname Solar](doc:fuel-opname)", guna: "Menyamakan stok sistem dengan isi tangki.", kapan: "Akhir bulan, atau saat selisihnya besar" },
          { menu: "[Tutup Bulan Solar](doc:fuel-tutup-bulan)", guna: "Mengunci transaksi satu bulan.", kapan: "Setelah bulan selesai" },
          { menu: "[Laporan](doc:fuel-laporan)", guna: "Melihat dan mengunduh rekap.", kapan: "Kapan saja" },
        ]} />
      <Callout type="info" title="Pelunasan BBM antar perusahaan">
        Solar yang dipakai unit milik perusahaan lain diselesaikan di menu Chasier, bukan di Fuel Management.
      </Callout>
    </DocSection>
  );
}

export function SecPeran() {
  return (
    <DocSection id="peran" number="2" title="Siapa melakukan apa">
      <DocTable
        columns={[{ key: "siapa", label: "Peran", width: 200 }, { key: "tugas", label: "Tugas" }, { key: "layar", label: "Layar utama", width: 240 }]}
        rows={[
          { siapa: "**Admin fuel**", tugas: "Menyiapkan data master dan memperbaiki transaksi yang salah.", layar: "Master, Cabang, Stok Solar" },
          { siapa: "**Pembuat PO**", tugas: "Membuat dan mengajukan PO, serta mengajukan revisi.", layar: "Purchase Order" },
          { siapa: "**Penyetuju PO**", tugas: "Menyetujui atau menolak PO.", layar: "Purchase Order" },
          { siapa: "**Petugas penerima**", tugas: "Mengukur tangki sebelum dan sesudah bongkar, lalu mengajukan penerimaan.", layar: "Penerimaan" },
          { siapa: "**Verifikator**", tugas: "Memeriksa penerimaan. Stok baru bertambah setelah diverifikasi.", layar: "Penerimaan" },
          { siapa: "**Petugas pengisian**", tugas: "Mencatat setiap solar yang diisikan ke unit.", layar: "Solar Keluar" },
          { siapa: "**Petugas sonding**", tugas: "Mengukur semua tangki setiap pagi.", layar: "Sonding Tutup" },
          { siapa: "**Akuntan**", tugas: "Memeriksa opname, tutup bulan, dan laporan.", layar: "Opname Solar, Tutup Bulan Solar, Laporan" },
        ]} />
      <SubTitle id="peran-dua-orang">2.1 Pekerjaan yang harus dilakukan dua orang</SubTitle>
      <P>Pembuat atau pengaju tidak bisa menyetujui dokumennya sendiri. Aturan ini berlaku untuk PO, Penerimaan, dan Opname. Siapkan paling sedikit dua orang per cabang.</P>
      <SubTitle id="peran-akses">2.2 Arti hak akses</SubTitle>
      <P>Hak akses diatur admin per layar. Bila sebuah tombol tidak tampil, biasanya hak aksesnya belum diberikan.</P>
      <DocTable
        columns={[{ key: "hak", label: "Hak akses", width: 160 }, { key: "arti", label: "Yang bisa dilakukan" }]}
        rows={[
          { hak: "**Lihat**", arti: "Membuka layar dan rinciannya." },
          { hak: "**Tambah**", arti: "Membuat data baru. Di Tutup Bulan Solar, hak ini dipakai untuk menutup bulan." },
          { hak: "**Ubah**", arti: "Memperbaiki data yang sudah ada." },
          { hak: "**Hapus**", arti: "Menghapus transaksi, misalnya Solar Keluar atau Transfer yang salah." },
          { hak: "**Setujui**", arti: "Menyetujui atau menolak PO dan Opname, memverifikasi Penerimaan, dan membuka kembali bulan yang sudah ditutup." },
        ]} />
    </DocSection>
  );
}
