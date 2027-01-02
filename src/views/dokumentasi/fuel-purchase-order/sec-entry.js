"use client";

import { DocSection, Steps, SubTitle } from "../components";

export function SecEntry() {
  return (
    <DocSection id="entry" number="5" title="Langkah entry">
      <SubTitle id="entry-buat">5.1 Untuk pembuat PO</SubTitle>
      <Steps steps={[
        { title: "Pastikan cabangnya benar", body: "Buka tab [[Cabang]] dan periksa cabang aktifnya. Form PO tidak menampilkan nama cabang, dan cabang PO tidak bisa diganti setelah disimpan." },
        { title: "Klik + Buat PO, lalu isi tanggal PO dan supplier", body: "TOP, harga dasar, dan OAT terisi sendiri bila harga periodenya ada." },
        { title: "Isi qty, tanggal kirim, dan alamat kirim", body: "Periksa sisa ruang tangki di [Stok Solar](doc:fuel-stok) supaya solar yang dipesan muat." },
        { title: "Cocokkan harga dengan surat harga supplier", body: "Lihat panel Rincian harga per liter. Bandingkan harga per liter dan total rupiahnya, bukan hanya harga dasarnya." },
        { title: "Tambahkan lampiran, lalu klik Ajukan", body: "PO mendapat nomor. Beri tahu penyetuju nomor itu." },
        { title: "Setelah disetujui, unduh PDF dan kirim ke supplier", body: "Aplikasi tidak mengirim PO ke supplier. Petugas penerima akan memilih nomor PO ini saat solar datang." },
      ]} />

      <SubTitle id="entry-setuju">5.2 Untuk penyetuju</SubTitle>
      <Steps steps={[
        { title: "Buka PO berstatus Menunggu persetujuan", body: "Di daftar, pilih status [[Menunggu persetujuan]]. Pilih [[Bulan: Semua]] supaya PO dari bulan lain ikut tampil." },
        { title: "Baca lampiran dan cocokkan angkanya", body: "Bandingkan harga dasar, OAT, liter, dan tanggal kirim dengan surat harga. Rincian PO tidak memberi tanda bila pembuat menimpa harga periode." },
        { title: "Untuk revisi, baca alasannya di Riwayat", body: "Periksa nilai yang berwarna kuning. Supplier, tanggal PO, alamat, nama barang, dan catatan harus Anda baca sendiri karena perubahannya tidak ditandai." },
        { title: "Klik Setujui atau Tolak", body: "Bila menolak, tulis angka yang benar di alasannya." },
      ]} />
    </DocSection>
  );
}
