"use client";

import { StockWalk } from "../visuals";
import { Bullets, Calc, Callout, DocSection, DocTable, P, SubTitle } from "../components";

export function SecHitung() {
  return (
    <DocSection id="hitung" number="6" title="HM/KM, pekerjaan, dan pengaruh ke stok">
      <SubTitle id="hitung-hm">6.1 HM atau KM, dan cara membacanya</SubTitle>
      <P>Anda tidak memilih satuannya. Sistem menentukannya dari kategori unit di Master Equipment.</P>
      <DocTable
        columns={[{ key: "satuan", label: "Satuan", width: 90 }, { key: "unit", label: "Kategori unit", width: 220 }, { key: "arti", label: "Artinya" }, { key: "baca", label: "Cara membaca" }]}
        rows={[
          { satuan: "**KM**", unit: "DT, LV, dan TR", arti: "Jarak yang sudah ditempuh.", baca: "Ambil angka total di odometer, bukan angka trip yang bisa dinolkan." },
          { satuan: "**HM**", unit: "Semua kategori lain, termasuk alat berat", arti: "Jam kerja mesin sejak unit dipakai.", baca: "Ambil angka di hour meter. Pada meter putar, angka paling kanan yang berbeda warna biasanya persepuluhan jam: 42105 dibaca 4210,5." },
        ]} />

      <SubTitle id="hitung-selisih">6.2 Selisih HM</SubTitle>
      <P>Selisih adalah HM/KM sekarang dikurangi HM/KM pengisian sebelumnya untuk unit yang sama. Dari sana terlihat berapa lama unit bekerja sejak terakhir diisi.</P>
      <Calc rows={[
        ["HM sekarang", "4.218,0"],
        ["HM pengisian terakhir", "4.210,5", { minus: true }],
        ["Selisih HM", "7,5 jam", { bold: true }],
        ["Jumlah yang diisikan", "330 L"],
        ["Kira-kira 330 ÷ 7,5", "44 L per jam", { bold: true }],
      ]} />
      <P>Angka per jam tidak tampil di layar ini. Hitungan resminya ada di [Laporan](doc:fuel-laporan) Efisiensi Unit, yang untuk alat berat memakai HM tertinggi dan terendah selama rentang laporan. Satu HM yang salah ketik merusak hasil seluruh rentang itu.</P>

      <SubTitle id="hitung-pekerjaan">6.3 Arti pilihan pekerjaan</SubTitle>
      <P>Pekerjaan mengelompokkan liter di Laporan Solar Keluar. Sejak integrasi akuntansi dinyalakan, pekerjaan juga menentukan divisi beban solarnya, untuk unit yang divisinya mengikuti pekerjaan.</P>
      <DocTable
        columns={[{ key: "kerja", label: "Pekerjaan", width: 170 }, { key: "divisi", label: "Divisi beban solar" }]}
        rows={[
          { kerja: "**Mining**", divisi: "Mining" },
          { kerja: "**Barging**", divisi: "Mining" },
          { kerja: "**Eksplorasi**", divisi: "Eksplorasi" },
          { kerja: "**Rental**", divisi: "Rental" },
          { kerja: "**Operation**", divisi: "Umum" },
        ]} />

      <SubTitle id="hitung-stok">6.4 Pengaruh ke stok tangki</SubTitle>
      <P>Stok berkurang sebesar liter yang dicatat, pada tanggal dan jam pengisian. Bila Anda mencatat pengisian kemarin, sistem menyisipkannya di kartu stok kemarin dan menghitung ulang saldo sesudahnya.</P>
      <StockWalk title="Stok TK-01 setelah tiga pengisian"
        desc="Stok awal 6.000 liter, berkurang 330 liter untuk EX-001, 180 liter untuk DT-101, dan 290 liter untuk EX-002. Stok akhir 5.200 liter."
        start={{ label: "Stok awal", value: 6000 }}
        steps={[{ label: "EX-001", value: -330 }, { label: "DT-101", value: -180 }, { label: "EX-002", value: -290 }]}
        end={{ label: "Stok akhir" }}
        note="Kotak bergaris putus-putus adalah pengurangan stok." />
      <P>Contoh bila SK-2702-0021 diubah dari 330 L menjadi 300 L. Baris lama tetap ada di kartu stok, diikuti dua baris baru:</P>
      <DocTable dense stack={false} maxWidth={640}
        columns={[{ key: "sumber", label: "Sumber" }, { key: "masuk", label: "Masuk (L)", align: "right", mono: true }, { key: "keluar", label: "Keluar (L)", align: "right", mono: true }, { key: "ket", label: "Keterangan" }]}
        rows={[
          { sumber: "Solar keluar", masuk: "-", keluar: "330,00", ket: "Catatan awal" },
          { sumber: "Koreksi", masuk: "330,00", keluar: "-", ket: "Membalik catatan awal" },
          { sumber: "Solar keluar", masuk: "-", keluar: "300,00", ket: "Catatan yang benar" },
        ]} />
      <Callout type="info" title="Kapan masuk ke akuntansi">
        <Bullets items={[
          "Solar Keluar tidak membuat jurnal satu per satu.",
          "Sejak integrasi akuntansi dinyalakan, liter sebulan dikirim ke mkgkeu saat bulannya ditutup di [Tutup Bulan Solar](doc:fuel-tutup-bulan).",
        ]} />
      </Callout>
    </DocSection>
  );
}
