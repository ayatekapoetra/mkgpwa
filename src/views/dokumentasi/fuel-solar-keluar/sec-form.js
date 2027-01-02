"use client";

import Diagram from "../Diagram";
import FormGuide from "../FormGuide";
import { Bullets, Callout, DocSection, DocTable, P, SubTitle } from "../components";
import { DIAGRAMS, FORMS } from "./data";

const KOLOM = [{ key: "bagian", label: "Bagian layar", width: 230 }, { key: "arti", label: "Gunanya" }];

export function SecForm() {
  return (
    <DocSection id="form" number="4" title="Keterangan layar dan cara mengisi form">
      <SubTitle id="form-daftar">4.1 Daftar Solar Keluar</SubTitle>
      <P>Daftar dibuka untuk **hari ini saja** dan hanya memuat tangki cabang yang sedang Anda buka. Untuk melihat hari lain, ganti tanggalnya.</P>
      <DocTable columns={KOLOM}
        rows={[
          { bagian: "[[Dari]] dan [[Sampai]]", arti: "Membatasi tanggal pengisian. Yang dipakai tanggal kalender, jadi pengisian pukul 03.00 tanggal 6 Februari dicari di tanggal 6." },
          { bagian: "[[Tangki: Semua]]", arti: "Menampilkan pengisian dari satu tangki saja." },
          { bagian: "[[Pekerjaan: Semua]]", arti: "Menampilkan satu pekerjaan saja." },
          { bagian: "[[Cari unit…]]", arti: "Mencari kode unit, nama unit, atau nomor Solar Keluar. Hasilnya tetap dibatasi tanggal yang dipilih." },
          { bagian: "HM/KM", arti: "Angka meter unit saat diisi, lengkap dengan satuannya." },
          { bagian: "Aksi", arti: "[[Lihat]] membuka rincian. [[Ubah]] tampil bila Anda punya hak aksesnya." },
          { bagian: "Total (filter)", arti: "Jumlah transaksi dan liter dari baris di halaman yang sedang tampil, paling banyak 25 baris. Bila datanya lebih dari satu halaman, pakai [Laporan](doc:fuel-laporan) untuk total lengkap." },
        ]} />
      <P>Daftar ini tidak punya tombol unduh. Untuk Excel atau PDF, buka [[Laporan]], pilih [[Solar Keluar]], lalu klik [[Unduh Excel]] atau [[Cetak PDF]].</P>

      <SubTitle id="form-rincian">4.2 Halaman rincian</SubTitle>
      <P>Klik [[Lihat]] di daftar. Judul halaman memuat nomornya, misalnya SK-2702-0021: SK untuk Solar Keluar, 2702 untuk Februari 2027, dan nomor urut bulan itu.</P>
      <DocTable columns={KOLOM}
        rows={[
          { bagian: "Rincian", arti: "Semua yang dicatat, ditambah **Selisih HM/KM** sejak pengisian sebelumnya." },
          { bagian: "Riwayat", arti: "Kapan catatan dibuat, diubah, atau dihapus, beserta nilai lama, nilai baru, dan alasannya. Nama datanya ditulis singkat: hm_km untuk HM/KM, jumlah untuk liter, tank_id untuk tangki, equipment_id untuk unit." },
          { bagian: "[[Ubah]] dan [[Hapus]]", arti: "Tampil bila Anda punya hak aksesnya dan catatan belum dihapus." },
        ]} />

      <SubTitle id="form-unit">4.3 Memilih unit: scan QR atau ketik kode</SubTitle>
      <Diagram data={DIAGRAMS.unit} />
      <P>Kotak hijau juga menampilkan pengisian terakhir unit itu, misalnya **HM terakhir 4.210,5 · isi terakhir 04-02 14.10 (330 L)**. Bandingkan dengan unit di depan Anda. Bila kodenya berbeda, label QR tertempel di unit yang salah.</P>
      <Callout type="info" title="Mengizinkan kamera">
        <Bullets items={[
          "Saat pertama kali scan, ponsel bertanya apakah kamera boleh dipakai. Pilih **Izinkan**.",
          "Terlanjur menolak di Android: ketuk ikon di sebelah kiri alamat web, buka izin, lalu izinkan kamera.",
          "Terlanjur menolak di iPhone: buka Pengaturan, pilih aplikasi perambannya, lalu izinkan kamera.",
          "Setelah itu muat ulang halaman dan klik [[Scan QR Unit]] lagi. Sementara belum bisa, ketik saja kode unitnya.",
        ]} />
      </Callout>

      <SubTitle id="form-tambah">4.4 Mengisi form Solar Keluar</SubTitle>
      <FormGuide id="tambah" form={FORMS.tambah} />

      <SubTitle id="form-peringatan">4.5 Peringatan kuning yang tidak menghalangi</SubTitle>
      <P>Dua peringatan ini meminta Anda memeriksa ulang. Bila datanya memang benar, catatan tetap bisa disimpan.</P>
      <DocTable
        columns={[{ key: "pesan", label: "Peringatan", width: 230 }, { key: "cek", label: "Yang diperiksa" }, { key: "simpan", label: "Tetap simpan bila" }]}
        rows={[
          { pesan: "**HM/KM lebih kecil dari pengisian terakhir**", cek: "Unitnya benar, dan tidak ada angka yang terbalik atau kurang satu digit.", simpan: "Meter unit baru diganti, atau Anda sedang mencatat pengisian lama yang terlewat." },
          { pesan: "**Jumlah melebihi saldo tangki**", cek: "Liternya benar, tangkinya benar, dan solar yang datang sudah diverifikasi di [Penerimaan](doc:fuel-penerimaan).", simpan: "Solarnya memang keluar dari tangki itu. Stok di sistem akan minus sampai data yang kurang dilengkapi." },
        ]} />

      <SubTitle id="form-ubah">4.6 Mengubah Solar Keluar</SubTitle>
      <FormGuide id="ubah" form={FORMS.ubah} />

      <SubTitle id="form-hapus">4.7 Menghapus Solar Keluar</SubTitle>
      <FormGuide id="hapus" form={FORMS.hapus} />

      <SubTitle id="form-label">4.8 Mencetak label QR unit</SubTitle>
      <P>Labelnya dibuat di layar Stok Solar, bukan di Solar Keluar. Satu lembar A4 memuat 8 label. Tiap label berisi QR, kode unit, nama, dan kategorinya.</P>
      <FormGuide id="label" form={FORMS.label} />
      <Callout type="tip" title="Menempel label">
        Cetak PDF pada ukuran sebenarnya, gunting pada garis putus-putus, lindungi dari air dan oli, lalu tempel di tempat yang mudah dijangkau kamera. Scan sekali untuk memastikan kode unitnya cocok.
      </Callout>
    </DocSection>
  );
}
