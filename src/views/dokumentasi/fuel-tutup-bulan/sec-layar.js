"use client";

import FormGuide from "../FormGuide";
import { Callout, DocSection, DocTable, P, SubTitle } from "../components";
import { FORMS } from "./data";

export function SecLayar() {
  return (
    <DocSection id="form" number="4" title="Keterangan layar dan cara mengisi form">
      <SubTitle id="form-daftar">4.1 Daftar bulan</SubTitle>
      <P>Daftar menampilkan cabang yang sedang Anda buka, bulan terbaru di atas, paling banyak 18 bulan terakhir.</P>
      <DocTable
        columns={[{ key: "kolom", label: "Kolom", width: 190 }, { key: "arti", label: "Artinya" }]}
        rows={[
          { kolom: "Status", arti: "**Bulan berjalan** untuk bulan ini, **Belum ditutup**, **Ditutup**, atau **Dibuka lagi**." },
          { kolom: "Ditutup oleh", arti: "Nama dan waktu penutupan. Berisi tanda - selama bulan tidak dalam keadaan ditutup." },
          { kolom: "Jurnal", arti: "Status kiriman liter ke mkgkeu. Artinya ada di [bagian 4.3](doc:#form-kirim)." },
          { kolom: "Aksi", arti: "[[Periksa]] membuka daftar pemeriksaan bulan yang belum ditutup. [[Lihat]] membuka rincian bulan yang sudah ditutup." },
        ]} />

      <SubTitle id="form-rincian">4.2 Rincian satu bulan</SubTitle>
      <DocTable
        columns={[{ key: "bagian", label: "Bagian layar", width: 230 }, { key: "arti", label: "Gunanya" }]}
        rows={[
          { bagian: "Judul dan status", arti: "Bulan, cabang, status bulan, dan status kiriman ke mkgkeu. Bila sudah ditutup, tampil nama penutup dan waktunya." },
          { bagian: "[[Tutup Bulan]]", arti: "Tampil bila Anda punya hak akses Tambah. Tombolnya mati selama masih ada pemeriksaan merah." },
          { bagian: "[[Buka Lagi]]", arti: "Tampil di bulan yang sudah ditutup, untuk pemilik hak akses Setujui." },
          { bagian: "Pemeriksaan sebelum tutup", arti: "Daftar syarat menutup bulan. Di kanan atas tertulis berapa yang harus diperbaiki, atau **Siap ditutup**. Rinciannya di [bagian 5](doc:#periksa). Hilang setelah bulan ditutup." },
          { bagian: "Ringkasan liter", arti: "Stok awal, semua yang masuk dan keluar, dan stok akhir cabang itu. Lihat [bagian 7](doc:#liter)." },
          { bagian: "Riwayat", arti: "Siapa menutup dan membuka bulan ini, kapan, dan alasannya. Tampil setelah bulan pernah ditutup." },
          { bagian: "Liter per tangki", arti: "Angka yang sama, dirinci per tangki." },
        ]} />

      <SubTitle id="form-kirim">4.3 Status kiriman ke mkgkeu</SubTitle>
      <P>Yang dikirim hanya liter. Nilai rupiahnya dihitung di mkgkeu, menu Persediaan, Proses HPP BBM.</P>
      <DocTable
        columns={[{ key: "status", label: "Tulisan di kolom Jurnal", width: 240 }, { key: "arti", label: "Artinya" }, { key: "aksi", label: "Yang perlu dilakukan" }]}
        rows={[
          { status: "Tidak dijurnal", arti: "Bulan itu sebelum integrasi akuntansi dinyalakan. Menutupnya hanya mengunci transaksi.", aksi: "Tidak ada." },
          { status: "-", arti: "Bulan itu akan dikirim ke mkgkeu, tetapi belum pernah ditutup.", aksi: "Tutup bulannya bila sudah waktunya." },
          { status: "Menunggu dikirim ke mkgkeu", arti: "Bulan sudah ditutup dan kirimannya masih antre.", aksi: "Tunggu, lalu muat ulang halaman." },
          { status: "Terkirim ke mkgkeu", arti: "Liter sudah diterima mkgkeu.", aksi: "Akuntan bisa melanjutkan Proses HPP BBM." },
          { status: "Gagal di mkgkeu", arti: "mkgkeu menolak kiriman. Alasannya tampil di kotak merah pada rincian bulan. Bulannya tetap tertutup.", aksi: "Kirimkan alasan itu ke akuntan. Penyebabnya diselesaikan di mkgkeu, menu Pengaturan, Perlu Tindakan." },
          { status: "Pembukaan terkirim", arti: "Bulan dibuka lagi dan mkgkeu sudah diberi tahu. Liter kiriman lama tidak dipakai lagi.", aksi: "Selesaikan koreksi, lalu tutup bulan lagi supaya liter yang baru terkirim." },
        ]} />

      <SubTitle id="form-tutup">4.4 Jendela konfirmasi Tutup Bulan</SubTitle>
      <P>Setelah [[Tutup Bulan]] diklik, muncul pertanyaan konfirmasi tanpa isian. Periksa nama bulan dan cabangnya, lalu klik [[Tutup Bulan]] sekali lagi. Klik [[Kembali]] bila belum yakin.</P>

      <SubTitle id="form-buka">4.5 Membuka bulan kembali</SubTitle>
      <FormGuide id="buka" form={FORMS.buka} />
      <Callout type="warning" title="Jangan biarkan bulan terbuka">
        Selama bulan berstatus Dibuka lagi, siapa pun yang punya hak akses transaksi bisa mengubah datanya. Tutup kembali pada hari yang sama bila memungkinkan.
      </Callout>
    </DocSection>
  );
}
