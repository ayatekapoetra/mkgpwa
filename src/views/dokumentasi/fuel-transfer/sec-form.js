"use client";

import FormGuide from "../FormGuide";
import { Callout, DocSection, DocTable, P, Steps, SubTitle } from "../components";
import { FORMS } from "./data";

export function SecForm() {
  return (
    <DocSection id="form" number="4" title="Keterangan layar dan cara mengisi form">
      <SubTitle id="form-daftar">4.1 Daftar transfer</SubTitle>
      <P>Daftar dibuka sejak awal bulan ini. Transfer lintas cabang tampil di kedua cabang.</P>
      <DocTable
        columns={[{ key: "bagian", label: "Bagian layar", width: 220 }, { key: "arti", label: "Gunanya" }]}
        rows={[
          { bagian: "Filter [[Dari]] dan [[Sampai]]", arti: "Membatasi tanggal transfer yang tampil." },
          { bagian: "Filter [[Jenis]] dan [[Tangki]]", arti: "Menampilkan satu jenis transfer, atau semua transfer yang menyentuh satu tangki." },
          { bagian: "Asal → Tujuan", arti: "Arah perpindahan. Untuk transfer mitra, salah satu sisinya adalah nama mitra." },
          { bagian: "Status", arti: "Piutang untuk Supply ke mitra, Utang untuk Terima dari mitra. Antar tangki tidak berstatus." },
          { bagian: "Kartu Utang / Piutang Mitra", arti: "Jumlah liter per mitra: Utang, Piutang, dan Neto (selisih keduanya). Angkanya dari semua transfer, tidak ikut filter tanggal." },
          { bagian: "Aksi", arti: "[[Lihat]] membuka rincian dan riwayat perubahan. [[Ubah]] tampil bila Anda punya hak akses." },
        ]} />

      <SubTitle id="form-tambah">4.2 Mengisi form transfer</SubTitle>
      <FormGuide id="tambah" form={FORMS.tambah} />
      <Callout type="info" title="Peringatan stok minus">
        Bila liter yang diketik lebih besar dari saldo tangki asal, muncul peringatan kuning. Transfer tetap bisa disimpan, tetapi stok di sistem akan minus.
        Periksa dulu apakah ada penerimaan yang belum diverifikasi atau liter yang salah ketik.
      </Callout>

      <SubTitle id="form-ubah">4.3 Mengubah transfer</SubTitle>
      <FormGuide id="ubah" form={FORMS.ubah} />
    </DocSection>
  );
}

export function SecEntry() {
  return (
    <DocSection id="entry" number="5" title="Langkah entry">
      <Steps steps={[
        { title: "Pastikan cabangnya benar", body: "Buka tab [[Cabang]] dan periksa cabang aktifnya. Layar Transfer tidak menampilkan nama cabang." },
        { title: "Klik + Transfer dan pilih jenisnya", body: "Antar tangki, Supply ke mitra, atau Terima dari mitra. Isian di bawahnya menyesuaikan." },
        { title: "Isi tanggal, jam, dan jumlah liter", body: "Pakai tanggal solar benar-benar dipindahkan, bukan tanggal mengetik." },
        { title: "Klik tangki asal, tangki tujuan, atau mitra", body: "Bandingkan saldo tangki yang tampil dengan perkiraan Anda. Bila jauh berbeda, periksa kartu stoknya dulu." },
        { title: "Baca kotak biru, lalu Simpan", body: "Kotak itu menyebut stok yang akan berkurang dan bertambah. Setelah [[Simpan]], transfer mendapat nomor seperti TRF-2702-0004." },
      ]} />
    </DocSection>
  );
}
