"use client";

import FormGuide from "../FormGuide";
import { Bullets, Callout, DocSection, DocTable, P, SubTitle } from "../components";
import { FORMS } from "./data";

const KOLOM = [{ key: "nama", label: "Kolom atau tombol", width: 230 }, { key: "arti", label: "Artinya" }];

export function SecForm() {
  return (
    <DocSection id="form" number="4" title="Keterangan layar dan cara mengisi form">
      <SubTitle id="form-umum">4.1 Bagian yang sama di semua tab</SubTitle>
      <DocTable
        columns={[{ key: "nama", label: "Bagian", width: 230 }, { key: "arti", label: "Gunanya" }]}
        rows={[
          { nama: "Kotak pencarian", arti: "Menyaring baris menurut nama, kode, atau isi lain di tab itu. Di tab Fuel Rate pencarian hanya membaca nama model." },
          { nama: "Status", arti: "Pilih Aktif, Nonaktif, atau Semua. Saat tab dibuka, pilihannya Aktif. Di tab Harga Periode dan Mitra Transfer semua data tetap tampil, jadi lihat kolom Status di tabelnya." },
          { nama: "[[+ Tambah …]]", arti: "Membuka form data baru. Tampil bila Anda punya hak Tambah." },
          { nama: "Kolom Aksi", arti: "Ikon pensil membuka form ubah. Ikon di sebelahnya menonaktifkan atau mengaktifkan lagi." },
        ]} />
      <Callout type="info" title="Cara mengetik angka">
        Pakai koma untuk desimal dan titik untuk ribuan. Ketik 7,5 untuk tujuh setengah, dan 20.000 atau 20000 untuk dua puluh ribu.
      </Callout>

      <SubTitle id="form-supplier">4.2 Tab Supplier</SubTitle>
      <DocTable columns={KOLOM} rows={[
        { nama: "Nama, Kontak, Alamat", arti: "Identitas supplier, sama dengan yang ada di Master Pemasok." },
        { nama: "Tempo", arti: "Jangka waktu bayar dalam hari. Periksa bila tertulis 0, mungkin belum diisi." },
      ]} />
      <FormGuide id="supplier" form={FORMS.supplier} />
      <P>Supplier BBM juga bisa muncul di tab ini tanpa Anda tambahkan, yaitu bila seseorang mengubah kategori pemasoknya menjadi Fuel di Master Pemasok. Tarif awalnya PPN dan PBBKB standar dengan pembulatan. Buka dan cocokkan dulu sebelum dipakai di PO.</P>

      <SubTitle id="form-transportir">4.3 Tab Transportir</SubTitle>
      <P>Daftarnya berisi nama, alamat, telepon, dan nama kontak pengangkut.</P>
      <FormGuide id="transportir" form={FORMS.transportir} />

      <SubTitle id="form-tangki">4.4 Tab Tangki</SubTitle>
      <P>Yang tampil hanya tangki di cabang yang boleh Anda buka.</P>
      <DocTable columns={KOLOM} rows={[
        { nama: "Metode", arti: "Cara menghitung liter: Linear atau Tabel kalibrasi." },
        { nama: "Cabang", arti: "Cabang tempat tangki itu berada sekarang." },
        { nama: "Kalkulator & tabel kalibrasi", arti: "Panel di kanan, terbuka saat baris tangki diklik. Ketik Tinggi (cm) untuk melihat liternya. Panel ini tidak menyimpan apa pun." },
        { nama: "Ikon jam", arti: "Riwayat cabang: kapan tangki itu pindah, oleh siapa, dan alasannya." },
        { nama: "[[Pindah cabang]]", arti: "Memindahkan tangki ke cabang lain mulai tanggal tertentu. Caranya ada di panduan [Cabang Fuel](doc:fuel-cabang)." },
      ]} />
      <FormGuide id="tangki" form={FORMS.tangki} />

      <SubTitle id="form-sonding">4.5 Pengaturan Sonding, di bawah tab Tangki</SubTitle>
      <P>Kartu ini mengatur batas selisih dan kewajiban [sonding](doc:fuel-sonding). Di bawah isiannya ada tabel Riwayat perubahan yang mencatat siapa mengubah apa.</P>
      <FormGuide id="sonding" form={FORMS.sonding} />

      <SubTitle id="form-rate">4.6 Tab Fuel Rate</SubTitle>
      <P>Kotak info di atas tabel menyebutkan berapa model aktif yang belum punya fuel rate. Unit dengan model itu tetap bisa diisi solar, hanya kolom Standar di laporannya yang kosong.</P>
      <FormGuide id="rate" form={FORMS.rate} />

      <SubTitle id="form-harga">4.7 Tab Harga Periode</SubTitle>
      <DocTable columns={KOLOM} rows={[
        { nama: "Harga dasar", arti: "Harga per liter sebelum pajak dan ongkos angkut, sesuai yang diisi." },
        { nama: "Harga per Liter", arti: "Harga setelah pajak dan ongkos angkut, dihitung dari tarif supplier yang berlaku **sekarang**. PO lama bisa berbeda bila tarifnya pernah diubah." },
        { nama: "Status periode", arti: "Berlaku: hari ini ada di dalam periodenya. Akan datang: belum mulai. Lewat: sudah berakhir." },
      ]} />
      <FormGuide id="harga" form={FORMS.harga} />

      <SubTitle id="form-alamat">4.8 Tab Alamat Kirim</SubTitle>
      <P>Daftarnya berisi nama lokasi, alamat, cabang, dan PIC. Alamat nonaktif tidak muncul di form PO.</P>
      <FormGuide id="alamat" form={FORMS.alamat} />

      <SubTitle id="form-mitra">4.9 Tab Mitra Transfer</SubTitle>
      <P>Daftarnya berisi kode dan nama mitra. Mitra baru langsung muncul sebagai tombol di form Transfer.</P>
      <FormGuide id="mitra" form={FORMS.mitra} />

      <SubTitle id="form-cabang">4.10 Tab Cabang</SubTitle>
      <P>Isian cabang, pengguna yang diizinkan, dan cara memindahkan tangki dijelaskan di panduan [Cabang Fuel](doc:fuel-cabang).</P>
      <Bullets items={["Buat cabang **sebelum** tangki, karena tangki baru masuk ke cabang yang sedang Anda pilih.", "Awalan nomor PO ditentukan di tab ini dan terkunci setelah PO pertama dibuat."]} />
    </DocSection>
  );
}
