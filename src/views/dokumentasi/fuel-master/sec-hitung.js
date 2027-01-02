"use client";

import { Callout, DocSection, DocTable, P, SubTitle, Calc } from "../components";
import { TankLevels } from "../visuals";

export function SecHitung() {
  return (
    <DocSection id="hitung" number="6" title="Cara sistem menghitung" intro="Semua harga, tangki, dan tera di bagian ini rekaan.">
      <SubTitle id="hitung-harga">6.1 Harga per liter</SubTitle>
      <P>Setiap elemen yang dicentang dihitung dari harga dasar atau dari ongkos angkut (OAT), lalu dijumlahkan. Contoh: harga dasar Rp 10.000, OAT Rp 500, semua elemen dicentang dengan persen standar, tanpa pembulatan.</P>
      <DocTable dense stack={false} maxWidth={720}
        columns={[{ key: "elemen", label: "Elemen" }, { key: "hitung", label: "Hitungan" }, { key: "nilai", label: "Rp per liter", align: "right", width: 130 }]}
        rows={[
          { elemen: "Harga dasar", hitung: "dari Harga Periode", nilai: "10.000,00" },
          { elemen: "PPN", hitung: "11% × 10.000", nilai: "1.100,00" },
          { elemen: "PBBKB", hitung: "7,5% × 10.000", nilai: "750,00" },
          { elemen: "PPh22", hitung: "0,3% × 10.000", nilai: "30,00" },
          { elemen: "Iuran Migas", hitung: "0,25% × 10.000", nilai: "25,00" },
          { elemen: "PPN Jasa", hitung: "11% × 500", nilai: "55,00" },
          { elemen: "PPh23 (mengurangi)", hitung: "2% × 500", nilai: "−10,00" },
          { elemen: <b>Harga satuan (sebelum OAT)</b>, hitung: "jumlah baris di atas", nilai: <b>11.950,00</b> },
          { elemen: "OAT", hitung: "ditambahkan terakhir", nilai: "500,00" },
          { elemen: <b>Total per liter (+ OAT)</b>, hitung: "", nilai: <b>12.450,00</b> },
        ]} />
      <Calc rows={[["Jumlah pesanan", "8.000 L"], ["Total per liter", "Rp 12.450"], ["Total PO", "Rp 99.600.000", { bold: true }]]} />
      <Callout type="info" title="Bila OAT tidak dicentang">
        Ongkos angkut, PPN Jasa, dan PPh23 menjadi 0, walaupun OAT diisi di Harga Periode atau di PO.
      </Callout>

      <SubTitle id="hitung-bulat">6.2 Akibat pembulatan harga satuan</SubTitle>
      <P>Contoh: harga dasar Rp 10.250, hanya PPN dan PBBKB yang dicentang, pesanan 8.000 L. PPN-nya 1.127,50 dan PBBKB-nya 768,75.</P>
      <DocTable dense stack={false} maxWidth={720}
        columns={[{ key: "pilihan", label: "Pembulatan" }, { key: "satuan", label: "Harga satuan", align: "right" }, { key: "total", label: "Total 8.000 L", align: "right" }]}
        rows={[
          { pilihan: "Tidak", satuan: "Rp 12.146,25", total: "Rp 97.170.000" },
          { pilihan: "Ya", satuan: "Rp 12.146", total: "Rp 97.168.000" },
        ]} />
      <P>Selisihnya Rp 2.000 dalam satu PO. Itu sebabnya pilihan ini harus mengikuti faktur supplier.</P>

      <SubTitle id="hitung-tangki">6.3 Tera per cm atau tabel kalibrasi</SubTitle>
      <P>Dua tangki di gambar sama-sama berkapasitas 20.000 L dan sama-sama terukur 80 cm, tetapi isinya berbeda karena bentuknya berbeda.</P>
      <TankLevels
        title="Tinggi 80 cm pada dua tangki yang berbeda"
        desc="Tangki TK-01 memakai tera 150 liter per cm, jadi 80 cm berisi 12.000 liter. Tangki TK-02 memakai tabel kalibrasi, dan menurut tabelnya 80 cm berisi 10.400 liter."
        tanks={[
          { label: "TK-01, Linear", cm: 80, maxCm: 133, liter: 12000, sub: "80 × tera 150" },
          { label: "TK-02, Tabel kalibrasi", cm: 80, maxCm: 140, liter: 10400, sub: "Dibaca dari tabel" },
        ]}
        note="Tangki silinder rebah menyempit di dasar dan di puncaknya, sehingga 1 cm di tengah berisi lebih banyak daripada 1 cm di dekat dasar. Tangki seperti ini harus memakai tabel." />
      <DocTable
        columns={[{ key: "hal", label: "Keadaan", width: 230 }, { key: "linear", label: "Linear" }, { key: "tabel", label: "Tabel kalibrasi" }]}
        rows={[
          { hal: "Cara menghitung", linear: "cm × tera", tabel: "Dibaca dari titik di tabel. Tinggi di antara dua titik dihitung sebanding." },
          { hal: "Tinggi melewati isi penuh", linear: "Liter berhenti di kapasitas. Dengan tera 150, tinggi 140 cm tetap 20.000 L.", tabel: "Di kalkulator, liter berhenti di titik terakhir. Di form sonding, tinggi di atas titik terakhir ditolak." },
          { hal: "Tinggi di bawah titik pertama", linear: "Tetap cm × tera.", tabel: "Dihitung sebanding dari 0 cm = 0 L." },
        ]} />

      <SubTitle id="hitung-antara">6.4 Tinggi di antara dua titik tabel</SubTitle>
      <P>Tabel TK-02 pada contoh di atas berisi titik berikut. Sonding menunjukkan 85 cm, yang tidak ada di tabel.</P>
      <DocTable dense stack={false} maxWidth={320}
        columns={[{ key: "cm", label: "cm", align: "right" }, { key: "liter", label: "liter", align: "right" }]}
        rows={[["0", "0"], ["20", "1.200"], ["40", "3.600"], ["60", "6.800"], ["80", "10.400"], ["100", "14.000"], ["120", "17.000"], ["140", "19.000"]].map(([cm, liter]) => ({ cm, liter }))} />
      <Calc rows={[
        ["Titik di bawahnya: 80 cm", "10.400 L"],
        ["Titik di atasnya: 100 cm", "14.000 L"],
        ["Isi untuk 20 cm di antaranya", "3.600 L"],
        ["Bagian untuk 5 cm (5 ÷ 20)", "900 L"],
        ["Isi pada 85 cm", "11.300 L", { bold: true }],
      ]} />
    </DocSection>
  );
}
