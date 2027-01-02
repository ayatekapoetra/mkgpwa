"use client";

import FormGuide from "../FormGuide";
import { Callout, DocSection, DocTable, P, Steps, SubTitle } from "../components";
import { FORMS } from "./data";

const KOLOM = [{ key: "bagian", label: "Bagian layar", width: 220 }, { key: "arti", label: "Artinya" }];

export function SecForm() {
  return (
    <DocSection id="form" number="4" title="Keterangan layar dan cara mengisi form">
      <SubTitle id="form-saldo">4.1 Kartu saldo tangki</SubTitle>
      <P>Satu kartu untuk tiap tangki aktif di cabang yang sedang Anda buka. Klik kartunya untuk langsung membuka kartu stok tangki itu.</P>
      <DocTable columns={KOLOM}
        rows={[
          { bagian: "Angka besar", arti: "Saldo terakhir dari seluruh catatan, dalam liter. Tidak ikut filter tanggal." },
          { bagian: "Batang warna", arti: "Seberapa penuh tangkinya dibanding kapasitas." },
          { bagian: "Kapasitas 10.000 L · 53%", arti: "Kapasitas tangki dari Master Fuel, dan saldo dibagi kapasitas." },
          { bagian: "**Belum ada saldo awal**", arti: "Tangki belum bisa dipakai untuk Solar Keluar dan Transfer. Isi dulu saldo awalnya." },
          { bagian: "**Saldo minus — data belum lengkap**", arti: "Solar yang tercatat keluar lebih banyak dari yang tercatat masuk. Lihat bagian 7 untuk mencari penyebabnya." },
        ]} />

      <SubTitle id="form-filter">4.2 Filter Kartu Stok</SubTitle>
      <DocTable columns={[{ key: "bagian", label: "Isian", width: 220 }, { key: "arti", label: "Cara memakainya" }]}
        rows={[
          { bagian: "[[Tangki]]", arti: "Wajib dipilih. Satu kartu stok selalu untuk satu tangki." },
          { bagian: "[[Dari]] dan [[Sampai]]", arti: "Terisi awal bulan ini sampai hari ini. Yang dipakai tanggal kalender. Untuk menelusuri hari operasional 5 Februari, pilih 5 sampai 6 Februari supaya pengisian dini hari ikut tampil." },
          { bagian: "[[Unduh Excel]]", arti: "Mengunduh baris yang sedang tampil, lengkap dengan saldo awal dan total. Di berkasnya, kolom Sumber ditulis dengan huruf besar, misalnya SOLAR_KELUAR. PINJAM_DARI berarti Terima dari mitra dan PINJAM_KE berarti Supply ke mitra." },
        ]} />

      <SubTitle id="form-saldo-awal">4.3 Mengisi saldo awal tangki</SubTitle>
      <FormGuide id="awal" form={FORMS.awal} />

      <SubTitle id="form-ubah-saldo">4.4 Mengubah saldo awal</SubTitle>
      <P>Berbeda dengan transaksi lain, perubahan ini langsung mengganti angka di baris **Saldo awal** kartu stok, tanpa baris koreksi.</P>
      <FormGuide id="ubah" form={FORMS.ubah} />
      <Callout type="warning" title="Bila kotaknya bertulisan Terkunci">
        Tangki itu sudah punya transaksi lain, jadi semua isian tidak bisa diubah. Betulkan selisihnya lewat [Opname Solar](doc:fuel-opname).
      </Callout>
    </DocSection>
  );
}

export function SecEntry() {
  return (
    <DocSection id="entry" number="5" title="Langkah mengisi saldo awal" intro="Dikerjakan satu kali untuk tiap tangki, sebelum tangki mulai dipakai di aplikasi.">
      <Steps steps={[
        { title: "Ukur isi tangki sebelum ada solar masuk atau keluar hari itu", body: "Celupkan tongkat ukur dan catat tingginya dalam cm. Untuk fuel truck tanpa tera, catat liternya." },
        { title: "Pastikan data tangkinya sudah benar", body: "Tera atau tabel ukur di [Master Fuel](doc:fuel-master) menentukan berapa liter dari tiap cm. Bila teranya salah, saldo awalnya ikut salah." },
        { title: "Buka tab Saldo Awal dan pilih tangkinya", body: "Kotak di bawahnya bertulisan **Belum ada saldo awal** bila memang belum pernah diisi." },
        { title: "Ganti tanggal dan isi hasil ukurnya", body: "Bandingkan liter pratinjau dengan perkiraan Anda. Bila jauh berbeda, periksa angka cm dan tera tangkinya." },
        { title: "Klik Simpan saldo awal, lalu periksa kartu saldonya", body: "Angkanya harus sama dengan liter tadi. Betulkan sekarang bila salah, karena setelah transaksi pertama sudah terkunci." },
      ]} />
    </DocSection>
  );
}
