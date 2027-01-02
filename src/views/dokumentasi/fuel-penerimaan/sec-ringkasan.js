"use client";

import { Bullets, Callout, DocSection, DocTable, SubTitle } from "../components";

export function SecRingkasan() {
  return (
    <DocSection id="ringkasan" number="1" title="Apa itu Penerimaan Solar"
      intro="Penerimaan mencatat solar dari supplier yang dibongkar ke tangki perusahaan. Satu truk yang dibongkar ke satu tangki dicatat sebagai satu penerimaan.">
      <Callout type="rule" title="Liter yang masuk stok adalah hasil ukur tangki">
        Tangki diukur sebelum dan sesudah bongkar. Selisih kedua ukuran itulah, ditambah koreksi bila ada, yang menambah stok. Angka di surat jalan hanya menjadi pembanding, untuk melihat apakah kiriman kurang.
      </Callout>

      <SubTitle id="ringkasan-pakai">1.1 Kapan dipakai</SubTitle>
      <Bullets items={[
        "Setiap kali truk tangki dari supplier datang dan solarnya dibongkar.",
        "Satu PO dikirim beberapa kali? Buat satu penerimaan untuk setiap kedatangan.",
        "Satu truk dibongkar ke dua tangki? Buat dua penerimaan, satu untuk setiap tangki.",
      ]} />

      <SubTitle id="ringkasan-bukan">1.2 Yang bukan penerimaan</SubTitle>
      <Bullets items={[
        "Solar pindah antar tangki atau dipinjam dari mitra dicatat di [Transfer](doc:fuel-transfer).",
        "Isi tangki yang berbeda dari stok sistem diperbaiki lewat [Opname Solar](doc:fuel-opname), bukan dengan penerimaan buatan.",
        "Isi tangki pada hari pertama aplikasi dipakai dicatat sebagai saldo awal di [Stok Solar](doc:fuel-stok).",
      ]} />
    </DocSection>
  );
}

export function SecPeran() {
  return (
    <DocSection id="peran" number="2" title="Siapa melakukan apa">
      <DocTable
        columns={[{ key: "siapa", label: "Siapa", width: 210 }, { key: "tugas", label: "Yang dilakukan" }, { key: "izin", label: "Hak akses yang dibutuhkan", width: 260 }]}
        rows={[
          { siapa: "**Petugas penerima**", tugas: "Mengukur tangki sebelum dan sesudah bongkar, mengisi form, melampirkan foto, lalu mengajukan. Memperbaiki penerimaan yang ditolak.", izin: "Menu Penerimaan: Lihat, Tambah, dan Ubah. Menu Master: Lihat, supaya daftar tangki dan transportir bisa dipilih." },
          { siapa: "**Verifikator**", tugas: "Mencocokkan angka dengan foto dan surat jalan, lalu memverifikasi atau menolak. Juga membatalkan verifikasi yang salah dan menutup PO. Di layar disebut Penanggung Jawab BBM (PJ BBM).", izin: "Menu Penerimaan: Lihat dan Setujui" },
          { siapa: "**Bagian pembelian**", tugas: "Memantau sisa kiriman tiap PO dan mengunduh BAST untuk supplier.", izin: "Menu Penerimaan: Lihat" },
        ]} />
      <Callout type="warning" title="Harus dua orang">
        Orang yang membuat atau mengajukan penerimaan tidak bisa memverifikasinya sendiri, walaupun punya hak akses Setujui. Yang tampil untuknya hanya tombol [[Tolak]].
      </Callout>
    </DocSection>
  );
}
