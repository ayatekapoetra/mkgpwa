"use client";

import FormGuide from "../FormGuide";
import { Bullets, Callout, DocSection, DocTable, P, SubTitle, Ui } from "../components";
import { FORMS } from "./data";

export function SecForm() {
  return (
    <DocSection id="form" number="4" title="Keterangan layar dan cara mengisi form">
      <SubTitle id="form-daftar">4.1 Tab Sonding: keadaan satu hari</SubTitle>
      <P>Tab ini menampilkan semua tangki cabang yang sedang Anda buka untuk satu hari operasional. Saat dibuka, harinya adalah kemarin.</P>
      <DocTable
        columns={[{ key: "bagian", label: "Bagian layar", width: 250 }, { key: "arti", label: "Gunanya" }]}
        rows={[
          { bagian: "Hari operasional ditutup", arti: "Hari yang ditampilkan. Tombol [[‹]] dan [[›]] memindahkan satu hari." },
          { bagian: "“2 dari 3 tangki sudah disonding”", arti: "Kemajuan hari itu. Hijau bila semua tangki sudah diukur." },
          { bagian: "“1 tangki belum → transaksi … terkunci”", arti: "Jumlah tangki yang menahan transaksi, dan tanggal transaksi yang ditahan." },
          { bagian: "Input sonding", arti: "Hasil ukur dalam cm. Untuk tangki yang diisi langsung dalam liter tertulis **Liter**. Baris yang belum diisi menampilkan kotak isian." },
          { bagian: "Liter, Stok sistem, Selisih", arti: "Hasil ukur dalam liter, stok menurut catatan, dan beda keduanya." },
          { bagian: "Toleransi", arti: "Batas selisih yang wajar untuk tangki itu, misalnya ±100 L." },
          { bagian: "Aksi", arti: "[[Foto]] dan [[Simpan]] untuk tangki yang belum diisi. [[Rincian]] dan [[Ubah]] untuk yang sudah." },
        ]} />

      <SubTitle id="form-input">4.2 Mengisi semua tangki sekaligus</SubTitle>
      <FormGuide id="input" form={FORMS.input} />
      <Callout type="info" title="Kenapa tombol Simpan mati">
        Belum ada tangki yang diisi, masih ada kotak bertanda merah, atau hari yang dipilih belum bisa diisi.
      </Callout>

      <SubTitle id="form-gagal">4.3 Bila sebagian tangki gagal disimpan</SubTitle>
      <P>Form menyimpan tangki satu per satu. Satu tangki yang gagal tidak membatalkan tangki lain. Hasilnya tertulis di tiap baris:</P>
      <DocTable
        columns={[{ key: "hasil", label: "Yang tertulis", width: 280 }, { key: "arti", label: "Artinya" }, { key: "lanjut", label: "Yang dilakukan" }]}
        rows={[
          { hasil: "✓ Tersimpan, atau ✓ Tersimpan + foto terunggah", arti: "Tangki itu selesai.", lanjut: "Tidak ada. Tangki ini tidak dikirim lagi." },
          { hasil: "✗ diikuti pesan", arti: "Tangki itu belum tersimpan.", lanjut: "Perbaiki sesuai pesannya, lalu klik [[Simpan]] lagi." },
          { hasil: "⚠ Tersimpan, foto gagal diunggah: …", arti: "Angkanya sudah masuk, fotonya belum.", lanjut: "Klik [[Unggah foto lagi]], atau [[Batal]] bila foto tidak diperlukan. Angkanya tetap tersimpan." },
        ]} />
      <P>Bila semua berhasil, layar kembali ke tab Sonding dengan pemberitahuan jumlah sonding yang tersimpan.</P>

      <SubTitle id="form-harian">4.4 Mengisi satu tangki dari daftar</SubTitle>
      <FormGuide id="harian" form={FORMS.harian} />

      <SubTitle id="form-ubah">4.5 Mengubah sonding</SubTitle>
      <FormGuide id="ubah" form={FORMS.ubah} />

      <SubTitle id="form-rincian">4.6 Rincian satu sonding</SubTitle>
      <P>Klik <Ui>Rincian</Ui> di daftar, atau klik angka selisih di tab Rekap. Pakai layar ini untuk mencari penyebab selisih.</P>
      <DocTable
        columns={[{ key: "bagian", label: "Bagian", width: 220 }, { key: "arti", label: "Isinya" }]}
        rows={[
          { bagian: "Kotak biru “Terkunci: …”", arti: "Alasan sonding tidak bisa diubah, beserta nomor transaksi hari berikutnya." },
          { bagian: "Transaksi hari itu", arti: "Semua perubahan stok pada hari operasional itu. Cocokkan dengan catatan lapangan untuk menemukan yang kurang atau salah liter." },
          { bagian: "Riwayat", arti: "Siapa mengisi dan mengubah, nilai lama ke nilai baru, dan alasannya. CREATE berarti pertama kali disimpan, UPDATE berarti diubah, LAMPIRAN_TAMBAH berarti foto ditambahkan." },
        ]} />

      <SubTitle id="form-rekap">4.7 Tab Rekap: beberapa hari sekaligus</SubTitle>
      <P>Rekap dibuka untuk 7 hari operasional terakhir. Baris adalah hari, kolom adalah tangki, dan isinya selisih dalam liter.</P>
      <DocTable
        columns={[{ key: "bagian", label: "Bagian layar", width: 250 }, { key: "arti", label: "Gunanya" }]}
        rows={[
          { bagian: "[[Dari]] dan [[Sampai]]", arti: "Rentang hari operasional, paling lama 62 hari." },
          { bagian: "[[Tangki]] dan [[Status]]", arti: "Menampilkan satu tangki, atau hanya sel berstatus OK, SELISIH, atau BELUM SONDING." },
          { bagian: "[[Terapkan]]", arti: "Menjalankan filter. Sebelum diklik, tabel masih memakai filter lama." },
          { bagian: "[[Unduh Excel]]", arti: "Mengunduh data sesuai filter yang sudah diterapkan: lembar Rincian dan lembar Matriks Selisih." },
          { bagian: "Empat kartu", arti: "Total sonding, OK beserta persennya, SELISIH, dan BELUM SONDING. Angkanya mengikuti tanggal dan tangki, tetapi tidak mengikuti filter Status." },
          { bagian: "Warna sel", arti: "Hijau OK, merah SELISIH, kuning BELUM, abu-abu belum wajib atau belum aktif. Klik sel yang sudah berisi untuk membuka rinciannya." },
        ]} />

      <SubTitle id="form-pengaturan">4.8 Pengaturan Sonding</SubTitle>
      <FormGuide id="pengaturan" form={FORMS.pengaturan} />
      <Callout type="warning" title="Sebelum mengisi tanggal wajib sonding">
        <Bullets items={[
          "Pastikan semua tangki aktif punya saldo awal dan cara ukur yang benar di [Master Fuel](doc:fuel-master).",
          "Beri tahu petugas semua cabang, karena kunci menyala di semua cabang sekaligus.",
          "Mengosongkan tanggalnya mematikan kunci dan menghilangkan status BELUM SONDING.",
        ]} />
      </Callout>
    </DocSection>
  );
}
