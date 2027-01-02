"use client";

import Diagram from "../Diagram";
import { StockWalk, TankLevels } from "../visuals";
import { Calc, Callout, DocSection, DocTable, P, Steps, SubTitle } from "../components";
import { DIAGRAMS } from "./data";

export function SecEntry() {
  return (
    <DocSection id="entry" number="5" title="Langkah entry">
      <Steps steps={[
        { title: "Ukur semua tangki", body: "Tunggu pengisian terakhir selesai. Catat cm tiap tangki, dan foto tongkat ukurnya." },
        { title: "Pastikan cabangnya benar", body: "Ganti cabang di tab [[Cabang]] bila perlu. Hanya tangki cabang itu yang tampil." },
        { title: "Klik + Input Sonding dan periksa harinya", body: "Pagi tanggal 6 Februari berarti mengisi hari operasional 5 Februari. Baca periodenya di samping tanggal." },
        { title: "Isi cm atau liter tiap tangki", body: "Lihat kolom Liter. Bila jauh dari perkiraan, baca ulang tongkat ukurnya sebelum menyimpan." },
        { title: "Tambahkan catatan dan foto", body: "Catatan dan foto tidak bisa ditambahkan setelah sonding tersimpan." },
        { title: "Klik Simpan dan baca hasilnya", body: "Bila ada baris bertanda ✗, perbaiki lalu klik [[Simpan]] lagi. Tab Sonding harus menunjukkan semua tangki sudah disonding." },
      ]} />
    </DocSection>
  );
}

export function SecHitung() {
  return (
    <DocSection id="hitung" number="6" title="Cara sistem menghitung">
      <SubTitle id="hitung-liter">6.1 Dari cm menjadi liter</SubTitle>
      <P>Cara hitungnya diatur per tangki di [Master Fuel](doc:fuel-master). Anda hanya perlu mengetik cm.</P>
      <TankLevels title="Dua cara menghitung liter dari tinggi solar"
        desc="Tangki TK-01 memakai tera 150 liter per cm, tinggi 82 cm menjadi 12.300 liter. Tangki TK-02 memakai tabel ukur, tinggi 54 cm menjadi 4.480 liter."
        tanks={[
          { label: "TK-01 memakai tera", cm: 82, maxCm: 133, liter: 12300, sub: "82 cm × tera 150" },
          { label: "TK-02 memakai tabel", cm: 54, maxCm: 100, liter: 4480, sub: "di antara baris 50 dan 60 cm" },
        ]} />
      <DocTable
        columns={[{ key: "tangki", label: "Tangki", width: 210 }, { key: "hitung", label: "Hitungannya" }, { key: "batas", label: "Batas isian" }]}
        rows={[
          { tangki: "**Punya tera**", hitung: "cm × tera. 82 × 150 = 12.300 L.", batas: "Setinggi kapasitas ditambah 1%. Kapasitas 20.000 L dengan tera 150 berarti 134,67 cm." },
          { tangki: "**Punya tabel ukur**", hitung: "Dihitung di antara dua baris terdekat. Tabel 50 cm = 4.000 L dan 60 cm = 5.200 L, maka 54 cm = 4.000 + 4/10 × 1.200 = 4.480 L.", batas: "Angka cm terbesar di tabel." },
          { tangki: "**Belum punya keduanya**", hitung: "Tidak dihitung. Liter diketik langsung.", batas: "Kapasitas ditambah 1%." },
        ]} />

      <SubTitle id="hitung-stok">6.2 Stok sistem sebagai pembanding</SubTitle>
      <P>Stok sistem adalah stok pada penutupan hari operasional itu, dihitung dari semua transaksi yang sudah mengubah kartu stok. Contoh TK-01:</P>
      <StockWalk title="Stok sistem TK-01 pada penutupan 5 Februari 2027"
        desc="Stok penutupan kemarin 9.000 liter, bertambah 8.000 liter dari penerimaan, berkurang 3.640 liter untuk unit, dan berkurang 1.000 liter karena transfer. Stok sistem 12.360 liter."
        start={{ label: "Penutupan 4 Februari", value: 9000 }}
        steps={[{ label: "Penerimaan", value: 8000 }, { label: "Solar Keluar", value: -3640 }, { label: "Transfer keluar", value: -1000 }]}
        end={{ label: "Stok sistem" }}
        note="Penerimaan yang belum diverifikasi tidak ikut dihitung, jadi sering menjadi penyebab selisih lebih." />
      <Callout type="info" title="Angkanya bisa berubah sesudah disimpan">
        Stok sistem dihitung ulang setiap layar dibuka. Bila ada transaksi hari itu yang baru dicatat atau dikoreksi, Selisih dan Status ikut berubah walau sondingnya tidak diubah.
      </Callout>

      <SubTitle id="hitung-selisih">6.3 Selisih dan toleransi</SubTitle>
      <P>Selisih = hasil sonding − stok sistem. Toleransi = persen di Pengaturan × kapasitas tangki. Contoh dengan toleransi 0,5%:</P>
      <Calc rows={[
        ["Hasil sonding TK-01", "12.300 L"],
        ["Stok sistem", "12.360 L", { minus: true }],
        ["Selisih", "−60 L", { bold: true }],
        ["Toleransi: 0,5% × 20.000 L", "±100 L"],
        ["Status", "OK", { bold: true }],
      ]} />
      <P>Selisih tepat 100 L masih OK. Mulai 100,01 L statusnya menjadi SELISIH. Karena dihitung dari kapasitas, tangki besar punya toleransi lebih lebar daripada tangki kecil.</P>

      <SubTitle id="hitung-telusur">6.4 Menelusuri status SELISIH</SubTitle>
      <Diagram data={DIAGRAMS.selisih} />
      <DocTable
        columns={[{ key: "tanda", label: "Tandanya", width: 260 }, { key: "sebab", label: "Penyebab yang paling sering" }]}
        rows={[
          { tanda: "Minus: isi tangki kurang", sebab: "Solar Keluar atau Transfer belum dicatat, liternya tercatat terlalu kecil, atau tangki diukur setelah pengisian pagi." },
          { tanda: "Plus: isi tangki lebih", sebab: "Penerimaan belum diverifikasi, Solar Keluar tercatat terlalu besar atau dua kali, atau tangki diukur sebelum pengisian terakhir." },
          { tanda: "Dua tangki selisih berlawanan", sebab: "Transaksi dicatat di tangki yang salah. Satu tangki minus, tangki lain plus dengan angka yang sama." },
        ]} />
    </DocSection>
  );
}
