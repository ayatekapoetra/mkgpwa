"use client";

import FormGuide from "../FormGuide";
import { Callout, DocSection, DocTable, P, Steps, SubTitle, Ui } from "../components";
import { FORMS } from "./data";

export function SecForm() {
  return (
    <DocSection id="form" number="4" title="Keterangan layar dan cara mengisi form">
      <SubTitle id="form-daftar">4.1 Daftar opname</SubTitle>
      <P>Daftar menampilkan opname cabang yang sedang Anda buka, dari hari yang paling baru. Klik satu baris untuk membuka rinciannya.</P>
      <DocTable
        columns={[{ key: "bagian", label: "Bagian layar", width: 220 }, { key: "arti", label: "Gunanya" }]}
        rows={[
          { bagian: "Filter [[Bulan]]", arti: "Menampilkan opname dengan hari operasional di bulan itu. Kosong berarti semua bulan." },
          { bagian: "Filter [[Status]]", arti: "Pilih **Menunggu persetujuan** untuk melihat pekerjaan penyetuju." },
          { bagian: "Nomor", arti: "Dibuat otomatis saat diajukan, misalnya OPN-2702-0001: bulan 02 tahun 2027, urutan pertama. Satu nomor untuk satu tangki." },
          { bagian: "Hari operasional", arti: "Hari yang stoknya disamakan, bukan tanggal pengajuan." },
          { bagian: "Stock (L), Nilai Sonding (L), Selisih (L)", arti: "Angka yang tersimpan di opname. Selisih plus berarti isi tangki lebih banyak dari catatan." },
        ]} />

      <SubTitle id="form-ajukan">4.2 Mengajukan opname</SubTitle>
      <FormGuide id="ajukan" form={FORMS.ajukan} />
      <Callout type="info" title="Semua atau tidak sama sekali">
        Bila satu tangki ditolak sistem, tidak ada tangki yang terajukan. Pesannya menyebut kode tangkinya. Perbaiki, atau hapus centang tangki itu, lalu ajukan lagi.
      </Callout>

      <SubTitle id="form-periksa">4.3 Memeriksa dan menyetujui</SubTitle>
      <P>Rincian opname tidak punya isian. Baca tiap barisnya dulu, lalu pilih tombol di bawah.</P>
      <DocTable
        columns={[{ key: "bagian", label: "Baris", width: 220 }, { key: "arti", label: "Yang diperiksa" }]}
        rows={[
          { bagian: "Stock", arti: "Selama menunggu: stok terbaru pada penutupan hari itu. Setelah disetujui: stok sebelum disesuaikan." },
          { bagian: "Nilai Sonding", arti: "Hasil ukur terbaru dari Sonding Tutup. Inilah stok tangki pada penutupan hari itu setelah disetujui." },
          { bagian: "Selisih", arti: "Merah dengan tulisan “melewati toleransi …” berarti perlu penjelasan. Tetap bisa disetujui." },
          { bagian: "Catatan sonding", arti: "Catatan petugas saat mengukur, bila ada." },
          { bagian: "Kotak kuning", arti: "Angka berubah sejak diajukan. Angka lamanya tertulis di kotak itu." },
          { bagian: "Kotak biru", arti: "Akibat bila Anda menyetujui: stok akhirnya dan tanggal yang akan terkunci." },
          { bagian: "Riwayat", arti: "Siapa mengajukan, menyetujui, menolak, atau membatalkan, beserta alasannya." },
        ]} />
      <Callout type="warning" title="Setujui langsung berlaku">
        <Ui>Setujui</Ui> tidak meminta konfirmasi lagi. Stok berubah dan transaksi tangki itu langsung terkunci.
      </Callout>

      <SubTitle id="form-tolak">4.4 Menolak opname</SubTitle>
      <FormGuide id="tolak" form={FORMS.tolak} />

      <SubTitle id="form-batal">4.5 Membatalkan opname</SubTitle>
      <FormGuide id="batal" form={FORMS.batal} />
    </DocSection>
  );
}

export function SecEntry() {
  return (
    <DocSection id="entry" number="5" title="Langkah entry">
      <SubTitle id="entry-pengaju">5.1 Pengaju</SubTitle>
      <Steps steps={[
        { title: "Pastikan semua transaksi sampai hari itu sudah dicatat", body: "Solar Keluar dan Transfer lengkap, dan semua penerimaan sudah diverifikasi atau ditolak." },
        { title: "Pastikan Sonding Tutup hari itu sudah diisi", body: "Tangki tanpa sonding tidak bisa dicentang. Klik [[Isi sonding]] di barisnya untuk mengisinya." },
        { title: "Klik + Ajukan Opname dan periksa harinya", body: "Untuk tutup bulan, pilih hari terakhir bulan itu." },
        { title: "Baca selisih tiap tangki", body: "Bila merah, telusuri dulu lewat [[Rincian]] di Sonding Tutup. Hapus centang tangki yang belum jelas penyebabnya." },
        { title: "Klik Ajukan, lalu beri tahu penyetuju", body: "Tiap tangki mendapat nomor sendiri dan berstatus Menunggu persetujuan. Stok belum berubah." },
      ]} />

      <SubTitle id="entry-penyetuju">5.2 Penyetuju</SubTitle>
      <Steps steps={[
        { title: "Saring status Menunggu persetujuan", body: "Kerjakan dari hari yang paling lama." },
        { title: "Buka satu opname dan bandingkan angkanya", body: "Perhatikan selisih merah, catatan sonding, dan kotak kuning." },
        { title: "Pilih tombolnya", body: "[[Setujui]] bila selisihnya wajar atau sudah dijelaskan. [[Tolak]] dengan alasan bila masih ada transaksi atau ukuran yang harus diperbaiki." },
      ]} />
    </DocSection>
  );
}
