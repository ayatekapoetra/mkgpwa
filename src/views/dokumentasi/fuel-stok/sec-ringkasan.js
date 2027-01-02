"use client";

import { Bullets, Callout, DocSection, DocTable, SubTitle } from "../components";

export function SecRingkasan() {
  return (
    <DocSection id="ringkasan" number="1" title="Apa itu Stok Solar"
      intro="Stok Solar menunjukkan isi tiap tangki menurut catatan aplikasi, dan dari mana angka itu berasal. Setiap liter yang masuk dan keluar tercatat sebagai satu baris.">
      <SubTitle id="ringkasan-layar">1.1 Isi layar</SubTitle>
      <DocTable
        columns={[{ key: "bagian", label: "Bagian", width: 200 }, { key: "guna", label: "Dipakai untuk" }]}
        rows={[
          { bagian: "**Kartu saldo**", guna: "Melihat saldo terakhir semua tangki sekaligus, di bagian atas layar." },
          { bagian: "Tab [[Kartu Stok]]", guna: "Melihat setiap pergerakan solar satu tangki dalam rentang tanggal, dan mengunduhnya ke Excel." },
          { bagian: "Tab [[Saldo Awal]]", guna: "Mengisi isi tangki pada hari pertama stoknya dicatat." },
          { bagian: "Tab [[Label QR Unit]]", guna: "Mencetak label QR untuk ditempel di unit. Dijelaskan di [Solar Keluar](doc:fuel-solar-keluar#form-label)." },
        ]} />

      <SubTitle id="ringkasan-bukan">1.2 Yang tidak dilakukan di sini</SubTitle>
      <Bullets items={[
        "Mencatat solar masuk atau keluar. Kartu stok terisi sendiri dari [Penerimaan](doc:fuel-penerimaan), [Solar Keluar](doc:fuel-solar-keluar), dan [Transfer](doc:fuel-transfer).",
        "Mengubah angka saldo. Perbaiki transaksi yang salah di layar asalnya.",
        "Menyamakan stok dengan isi tangki sebenarnya. Itu dikerjakan lewat [Opname Solar](doc:fuel-opname).",
      ]} />
    </DocSection>
  );
}

export function SecPeran() {
  return (
    <DocSection id="peran" number="2" title="Siapa melakukan apa">
      <DocTable
        columns={[{ key: "siapa", label: "Siapa", width: 200 }, { key: "tugas", label: "Yang dilakukan" }, { key: "izin", label: "Hak akses menu Stok Solar", width: 220 }]}
        rows={[
          { siapa: "**Petugas tangki**", tugas: "Memeriksa saldo sebelum mengisi atau memindahkan solar.", izin: "Lihat" },
          { siapa: "**Admin fuel**", tugas: "Mengisi dan membetulkan saldo awal tangki, serta mencetak label QR unit.", izin: "Lihat, Tambah, dan Ubah" },
          { siapa: "**Pengawas**", tugas: "Menelusuri selisih antara stok sistem dan hasil sonding.", izin: "Lihat" },
        ]} />
      <Callout type="info" title="Daftar tangki kosong?">
        Pilihan tangki di tab Kartu Stok dan pratinjau liter saldo awal memakai data Master Fuel, jadi akun Anda juga perlu hak akses Lihat di menu [Master](doc:fuel-master). Selama belum ada, klik kartu saldo tangkinya untuk membuka kartu stok.
      </Callout>
    </DocSection>
  );
}
