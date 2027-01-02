"use client";

import { Bullets, Calc, Callout, DocSection, DocTable, P, SubTitle } from "../components";

export function SecHitung() {
  return (
    <DocSection id="hitung" number="6" title="Cara menghitung angka turunan" intro="Sebagian kolom tidak diambil langsung dari transaksi, tetapi dihitung. Ini caranya, dengan angka rekaan.">
      <SubTitle id="hitung-ab">6.1 Efisiensi alat berat</SubTitle>
      <P>EX-001 diisi 3.200 L selama Februari. HM terkecil dari pengisiannya 5.100 dan terbesar 5.260. Standar modelnya di Fuel Rate 18 L/jam.</P>
      <Calc rows={[
        ["Jam pakai (5.260 - 5.100)", "160 jam"],
        ["Aktual (3.200 L ÷ 160 jam)", "20 L/jam"],
        ["Standar", "18 L/jam"],
        ["Efektivitas (18 ÷ 20 × 100)", "90%", { bold: true }],
        ["Solar tidak efektif (3.200 - 18 × 160)", "320 L", { bold: true }],
      ]} />
      <P>Efektivitas paling tinggi 100%. Unit yang lebih hemat dari standar tetap tertulis 100%, dan solar tidak efektifnya 0.</P>
      <Callout type="warning" title="Jangan menilai alat berat dari rentang pendek">
        Solar pengisian pertama ikut dihitung, padahal solar itu mengganti yang habis sebelum rentang dimulai. Pada rentang beberapa hari, unit terlihat jauh lebih boros dari sebenarnya. Pakai rentang minimal sebulan. Lihat [contoh kasus 2](doc:#kasus-2).
      </Callout>

      <SubTitle id="hitung-dt">6.2 Efisiensi dump truck</SubTitle>
      <P>DT-101 diisi 1.500 L selama Februari dan punya 120 ritase produksi. Standar modelnya 12 L/ritase.</P>
      <Calc rows={[
        ["Aktual (1.500 L ÷ 120 ritase)", "12,5 L/ritase"],
        ["Standar", "12 L/ritase"],
        ["Efektivitas (12 ÷ 12,5 × 100)", "96%", { bold: true }],
        ["Solar tidak efektif (1.500 - 12 × 120)", "60 L", { bold: true }],
      ]} />
      <P>HM tidak dipakai untuk DT. Bila ritasenya belum dicatat lengkap, DT terlihat boros. Periksa catatan ritasenya sebelum memeriksa unitnya.</P>

      <SubTitle id="hitung-pit">6.3 Membagi solar ke pit dan material</SubTitle>
      <P>Solar satu unit pada satu hari operasional dibagi sebanding jumlah ritasenya hari itu. Contoh: pada 10 Februari DT-101 diisi 300 L dan mengangkut 10 ritase.</P>
      <DocTable dense maxWidth={640}
        columns={[{ key: "m", label: "Material" }, { key: "p", label: "Pit" }, { key: "r", label: "Ritase", align: "right", mono: true }, { key: "h", label: "Hitungan" }, { key: "l", label: "Solar (L)", align: "right", mono: true }]}
        rows={[
          { m: "Saprolite", p: "Pit A", r: "6", h: "300 × 6 ÷ 10", l: "180" },
          { m: "OB", p: "Pit B", r: "4", h: "300 × 4 ÷ 10", l: "120" },
          { m: <b>Total</b>, p: "", r: <b>10</b>, h: "", l: <b>300</b> },
        ]} />
      <Bullets items={[
        "Dump truck dihitung dari ritase yang diangkutnya. Alat berat dihitung dari ritase yang dimuatnya sebagai excavator.",
        "Unit yang tidak punya ritase hari itu masuk baris **Tanpa ritase**. Solarnya tidak hilang dari total.",
        "Ritase yang dihitung hanya pada hari unit itu mengisi solar. Karena itu L/ritase di sini bisa berbeda dengan Aktual di Efisiensi Unit, yang menghitung semua ritase dalam rentang.",
      ]} />

      <SubTitle id="hitung-tempo">6.4 Jatuh tempo PO kredit</SubTitle>
      <P>Hitungannya mulai dari tanggal penerimaan terverifikasi yang terakhir, bukan dari tanggal PO. Contoh: tempo bayar 30 hari, solar terakhir diterima 10 Februari 2027, dan laporan dibuka 20 Februari.</P>
      <Calc rows={[
        ["Jatuh tempo (10 Februari + 30 hari)", "12 Maret 2027"],
        ["Sisa dari 20 Februari", "20 hari"],
        ["Tulisan di kolom Jatuh tempo", "20 hari lagi", { bold: true }],
      ]} />
      <P>Bila PO yang sama dikirim bertahap, jatuh temponya mundur setiap ada penerimaan baru. Laporan ini tidak tahu apakah PO sudah dibayar, jadi PO lunas pun bisa tertulis Overdue.</P>

      <SubTitle id="hitung-ok">6.5 Persen OK sonding</SubTitle>
      <P>TK-01 punya 28 hari wajib di Februari: 25 hari OK, 2 hari SELISIH, dan 1 hari tidak disonding. Persennya 25 ÷ 28 × 100 = **89,29%**.</P>
    </DocSection>
  );
}
