"use client";

import Diagram from "../Diagram";
import { OperationalDay } from "../visuals";
import { Callout, DocSection, DocTable, P, Steps, SubTitle } from "../components";
import { DIAGRAMS } from "./data";

export function SecPersiapan() {
  return (
    <DocSection id="persiapan" number="3" title="Persiapan sekali di awal"
      intro="Dikerjakan admin fuel sebelum cabang mulai mencatat transaksi.">
      <Diagram data={DIAGRAMS.persiapan} />
      <DocTable
        columns={[{ key: "no", label: "Langkah", width: 220 }, { key: "isi", label: "Yang disiapkan" }, { key: "akibat", label: "Bila terlewat" }]}
        rows={[
          { no: "**1. Cabang dan akses**", isi: "Kode cabang, 4 angka awalan nomor PO, dan pengguna yang boleh membukanya.", akibat: "Pengguna tidak bisa memilih cabang, jadi tidak bisa mencatat apa pun." },
          { no: "**2. Supplier dan harga**", isi: "Tarif pajak supplier dan periode harga yang sedang berlaku.", akibat: "Harga di PO harus diketik sendiri dan mudah salah." },
          { no: "**3. Tangki**", isi: "Kapasitas dan cara menghitung liter dari tinggi solar.", akibat: "Hasil ukur dalam cm tidak bisa diubah menjadi liter." },
          { no: "**4. Saldo awal**", isi: "Isi tangki pada hari pertama dipakai, diisi di [Stok Solar](doc:fuel-stok).", akibat: "Solar Keluar dan Transfer ditolak. Penerimaan bisa diverifikasi tetapi stoknya tidak bertambah. Sejak integrasi akuntansi dinyalakan, verifikasinya juga ditolak." },
          { no: "**5. Transportir dan alamat**", isi: "Perusahaan pengangkut dan alamat tujuan kirim.", akibat: "Alamat kirim tidak bisa dipilih di PO, dan transportir tidak bisa dipilih di Penerimaan." },
          { no: "**6. Mitra dan fuel rate**", isi: "Pihak yang pinjam-meminjam solar dan standar pemakaian tiap model unit.", akibat: "Transfer mitra tidak bisa dibuat, dan laporan efisiensi tidak punya pembanding." },
        ]} />
    </DocSection>
  );
}

export function SecHarian() {
  return (
    <DocSection id="harian" number="4" title="Rutinitas harian">
      <SubTitle id="harian-petugas">4.1 Siapa mengerjakan apa dalam satu hari</SubTitle>
      <Diagram data={DIAGRAMS.harian} />

      <SubTitle id="harian-operasional">4.2 Hari operasional berganti pukul 07.00</SubTitle>
      <P>Pengisian solar sering berlanjut sampai dini hari. Karena itu satu hari operasional dihitung dari pukul 07.00 sampai 06.59 keesokan harinya, waktu WITA.</P>
      <OperationalDay title="Contoh hari operasional 5 Februari"
        desc="Hari operasional 5 Februari berjalan dari pukul 07.00 tanggal 5 sampai 06.59 tanggal 6. Solar Keluar pukul 14.00 dan pukul 03.00 dini hari sama-sama masuk hari operasional 5 Februari. Sonding Tutup 5 Februari bisa diisi mulai pukul 06.00 tanggal 6."
        day="5 Februari" next="6 Februari"
        events={[
          { hour: 14, label: "Solar Keluar 14.00", sub: "masuk hari operasional\n5 Februari" },
          { hour: 27, label: "Solar Keluar 03.00", sub: "tetap masuk\n5 Februari", align: "end" },
          { hour: 30, label: "Sonding Tutup", sub: "untuk 5 Februari,\nmulai pukul 06.00", tone: "warning", align: "start" },
        ]} />
      <Callout type="info" title="Yang dihitung per tanggal biasa">
        Penerimaan, saldo awal, dan opname memakai tanggalnya saja, tanpa melihat jam.
      </Callout>

      <SubTitle id="harian-kunci">4.3 Kenapa sonding harus diisi lebih dulu</SubTitle>
      <P>Setelah admin mengaktifkan kewajiban sonding, Solar Keluar dan Transfer hari ini ditolak bila Sonding Tutup kemarin untuk tangki itu belum ada. Tujuannya supaya selisih ketahuan pada hari yang sama. Penerimaan tidak ikut terkunci.</P>
    </DocSection>
  );
}

export function SecBulanan() {
  return (
    <DocSection id="bulanan" number="5" title="Rutinitas akhir bulan">
      <Diagram data={DIAGRAMS.bulanan} />
      <Steps steps={[
        { title: "Verifikasi atau tolak semua penerimaan", body: "Penerimaan yang masih menunggu membuat bulan tidak bisa ditutup." },
        { title: "Isi sonding hari operasional terakhir", body: "Misalnya sonding 28 Februari, yang bisa diisi mulai 1 Maret pukul 06.00." },
        { title: "Ajukan dan setujui opname hari terakhir untuk semua tangki", body: "Angkanya diambil dari sonding hari itu, jadi sonding harus sudah benar. Lihat [Opname Solar](doc:fuel-opname)." },
        { title: "Tutup bulan", body: "Layar menampilkan daftar pemeriksaan. Yang belum lulus menyebut nomor dokumen atau tangki penyebabnya. Lihat [Tutup Bulan Solar](doc:fuel-tutup-bulan)." },
      ]} />
    </DocSection>
  );
}
