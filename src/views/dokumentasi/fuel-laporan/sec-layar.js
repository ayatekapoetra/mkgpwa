"use client";

import FormGuide from "../FormGuide";
import { Bullets, Callout, DocSection, DocTable, P, SubTitle } from "../components";
import { FORMS } from "./data";

export function SecLayar() {
  return (
    <DocSection id="form" number="3" title="Membaca layar Laporan" intro="Buka menu Fuel Management, Laporan. Kedelapan tab memakai susunan yang sama.">
      <SubTitle id="form-susunan">3.1 Susunan layar</SubTitle>
      <DocTable
        columns={[{ key: "bagian", label: "Bagian", width: 190 }, { key: "isi", label: "Isinya" }]}
        rows={[
          { bagian: "Deretan tab", isi: "Delapan jenis laporan. Pindah tab mengembalikan filter ke isian awal tab itu." },
          { bagian: "Filter", isi: "Tanggal, cabang, dan filter khusus tab itu. Di kanannya ada [[Terapkan]], [[Unduh Excel]], dan [[Cetak PDF]]." },
          { bagian: "Judul dan waktu dibuat", isi: "Menunjukkan kapan angkanya dihitung. Transaksi yang dicatat setelah jam itu belum termasuk." },
          { bagian: "Kartu ringkasan", isi: "Setiap kartu berisi empat angka: Hari ini, MTD, YTD, dan Rentang dipilih." },
          { bagian: "Tabel", isi: "Rekap di atas, rincian di bawah. Baris terakhir adalah total. Nomor bergaris bawah bisa diklik untuk membuka transaksinya." },
        ]} />
      <P>Tanda **—** berarti angkanya tidak bisa dihitung, misalnya karena standar unitnya belum diisi. Itu berbeda dengan angka 0.</P>

      <SubTitle id="form-filter">3.2 Filter yang ada di semua tab</SubTitle>
      <FormGuide id="umum" form={FORMS.umum} />

      <SubTitle id="form-jendela">3.3 Hari ini, MTD, YTD, dan Rentang dipilih</SubTitle>
      <P>Contoh: laporan dibuka 15 Februari 2027 pukul 10.00, dengan filter tanggal 1 sampai 31 Januari 2027.</P>
      <DocTable
        columns={[{ key: "nama", label: "Tulisan di kartu", width: 170 }, { key: "arti", label: "Yang dihitung" }, { key: "contoh", label: "Pada contoh ini", width: 230 }]}
        rows={[
          { nama: "**Hari ini**", arti: "Hari operasional yang sedang berjalan.", contoh: "15 Februari" },
          { nama: "**MTD**", arti: "Tanggal 1 bulan ini sampai hari ini.", contoh: "1 sampai 15 Februari" },
          { nama: "**YTD**", arti: "1 Januari tahun ini sampai hari ini.", contoh: "1 Januari sampai 15 Februari" },
          { nama: "**Rentang dipilih**", arti: "Tanggal yang Anda isi di Dari dan Sampai.", contoh: "1 sampai 31 Januari" },
        ]} />
      <Bullets items={[
        "Khusus Rekonsiliasi Sonding, Hari ini berarti hari operasional kemarin, karena sonding hari yang sedang berjalan belum waktunya diisi. MTD dan YTD-nya juga berakhir kemarin.",
        "Filter tanggal hanya mengubah **Rentang dipilih** dan isi tabel. Tiga angka lainnya selalu mengikuti tanggal hari ini.",
        "Filter lain, seperti Cabang atau Tangki, mengubah keempat angka.",
        "Arahkan kursor ke tulisan MTD atau YTD untuk melihat tanggal persisnya.",
      ]} />

      <SubTitle id="form-hari">3.4 Tanggal memakai hari operasional</SubTitle>
      <P>Satu hari dihitung dari pukul 07.00 sampai 06.59 besoknya, waktu WITA. Solar yang diisikan 2 Februari pukul 03.00 masuk ke 1 Februari. Karena itu tabel Rincian Solar Keluar punya dua kolom: **Hari operasional** dan **Tanggal**. Khusus Pembelian, tanggalnya adalah tanggal PO.</P>

      <SubTitle id="form-abdt">3.5 AB dan DT</SubTitle>
      <P>DT adalah unit berkategori DT, yaitu dump truck. AB adalah semua unit lainnya: excavator, dozer, sampai kendaraan ringan. Jumlah AB dan DT selalu sama dengan total.</P>
      <Callout type="tip" title="Mulai dari tabel rekap">
        Cari dulu baris yang janggal di tabel rekap, lalu persempit filternya. Rincian yang sudah pendek jauh lebih mudah dibaca.
      </Callout>
    </DocSection>
  );
}
