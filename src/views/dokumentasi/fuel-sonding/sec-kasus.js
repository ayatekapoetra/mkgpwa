"use client";

import { Bullets, Calc, CaseCard, DocSection } from "../components";

export function SecKasus() {
  return (
    <DocSection id="kasus" number="7" title="Contoh kasus" intro="Nama tangki, unit, dan angka di bawah ini rekaan. Toleransinya 0,5% dari kapasitas.">
      <CaseCard id="kasus-1" number="1" title="Sonding pagi untuk tiga tangki" tags={["Input Sonding"]}
        situation="Tanggal 6 Februari pukul 07.15 petugas mengukur TK-01 82 cm, TK-02 54 cm, dan TK-03 yang belum punya tera berisi 3.150 L.">
        <Bullets items={["Klik [[+ Input Sonding]]. Harinya sudah 5 Februari.", "Isi 82, 54, dan 3150 pada baris masing-masing. Satuan di ujung kotak menunjukkan cm atau L.", "Klik [[Simpan (3 tangki)]]. Solar Keluar tanggal 6 Februari bisa dicatat dari ketiga tangki."]} />
      </CaseCard>

      <CaseCard id="kasus-2" number="2" title="SELISIH karena Solar Keluar belum dicatat" tags={["Selisih minus"]}
        situation="Sonding TK-01 tanggal 5 Februari 12.300 L, sedangkan stok sistem 12.520 L. Dari catatan lapangan, DT-101 mengisi 200 L pukul 17.00 tetapi belum dicatat.">
        <Calc rows={[["Selisih semula: 12.300 − 12.520", "−220 L", { minus: true }], ["Solar Keluar DT-101 dicatat", "200 L"], ["Stok sistem menjadi", "12.320 L"], ["Selisih sekarang", "−20 L, status OK", { bold: true }]]} />
        <Bullets items={["Catat Solar Keluar itu dengan tanggal 5 Februari dan jam 17:00.", "Sondingnya tidak perlu diubah. Status berubah menjadi OK dengan sendirinya."]} />
      </CaseCard>

      <CaseCard id="kasus-3" number="3" title="Tangki terlanjur dipakai sebelum diukur" tags={["Waktu mengukur"]}
        situation="Tanggal 6 Februari pukul 07.30 EX-001 mengisi 450 L dari TK-01. Petugas baru mengukur pukul 08.30 dan mendapat 79 cm atau 11.850 L. Stok sistem penutupan 5 Februari 12.300 L.">
        <Bullets items={["Isi hasil ukur apa adanya dan tulis di catatan: diukur setelah pengisian 450 L pukul 07.30. Statusnya SELISIH −450 L.", "Solar Keluar 450 L itu dicatat di tanggal 6 Februari, jadi sonding 6 Februari akan cocok kembali.", "Jangan memakai sonding seperti ini untuk opname, karena stok akan dikurangi 450 L dua kali."]} />
      </CaseCard>

      <CaseCard id="kasus-4" number="4" title="Solar Keluar ditolak karena sonding hari libur kosong" tags={["Kunci transaksi"]}
        situation="Senin 8 Februari petugas mencatat Solar Keluar dari TK-02. Muncul kotak merah: sonding tutup 7 Februari belum diisi.">
        <Bullets items={["Klik [[Isi sonding TK-02 →]] di kotak merah. Form terbuka di tanggal 7 Februari dengan baris TK-02 ditandai.", "Ukur tangkinya, isi, lalu simpan. Kembali ke Solar Keluar dan simpan lagi.", "Bila 6 Februari juga kosong, transaksi tetap terbuka karena yang diperiksa hanya hari tepat sebelumnya. Hari itu tetap tercatat BELUM SONDING di Rekap."]} />
      </CaseCard>

      <CaseCard id="kasus-5" number="5" title="Sinyal hilang di tengah penyimpanan" tags={["Sebagian tersimpan"]}
        situation="Petugas menyimpan tiga tangki. TK-01 berhasil, TK-02 gagal karena sinyal hilang, dan foto TK-03 gagal terunggah.">
        <Bullets items={["Tetap di halaman itu. Jangan dimuat ulang, karena isian yang belum tersimpan akan hilang.", "Setelah sinyal kembali, klik [[Simpan (1 tangki)]]. TK-02 dikirim lagi, dan foto TK-03 diunggah ulang tanpa menyimpan angkanya dua kali."]} />
      </CaseCard>
    </DocSection>
  );
}
