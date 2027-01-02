"use client";

import { Bullets, CaseCard, DocSection } from "../components";

export function SecKasus() {
  return (
    <DocSection id="kasus" number="7" title="Contoh kasus" intro="Kode unit, tangki, nomor, dan angka di bawah ini rekaan.">
      <CaseCard id="kasus-1" number="1" title="Mengisi excavator di lapangan dengan scan QR" tags={["Scan QR", "HM"]}
        situation="EX-001 diisi 330 L dari fuel truck TK-02 tanggal 5 Februari pukul 14.10. Hour meter menunjukkan 4.218,0.">
        <Bullets items={[
          "Klik [[Scan QR Unit]] dan arahkan kamera ke label. Kotak hijau menampilkan EX-001 dengan HM terakhir 4.210,5.",
          "Klik TK-02, isi HM/KM 4218 dan jumlah 330, lalu klik [[Mining]]. Muncul **Selisih HM 7,5 sejak isi terakhir**.",
          "Klik [[Simpan]]. Stok TK-02 berkurang 330 L.",
        ]} />
      </CaseCard>

      <CaseCard id="kasus-2" number="2" title="Mengisi dump truck pukul 03.00" tags={["Hari operasional", "KM"]}
        situation="DT-101 diisi 180 L pada pukul 03.00 tanggal 6 Februari, masih shift malam tanggal 5.">
        <Bullets items={[
          "Isi tanggal 6 Februari dan jam 03:00. Angka KM diambil dari odometer, misalnya 86420.",
          "Catatan dihitung ke hari operasional 5 Februari, jadi ikut dicocokkan dengan Sonding Tutup 5 Februari.",
          "Di daftar Solar Keluar, catatan ini ada di tanggal 6 Februari.",
        ]} />
      </CaseCard>

      <CaseCard id="kasus-3" number="3" title="Salah mengetik liter" tags={["Ubah"]}
        situation="Meter pompa menunjukkan 300 L, tetapi tersimpan 330 L. Salahnya ketahuan sore hari.">
        <Bullets items={[
          "Buka catatannya, klik [[Ubah]], ganti jumlah menjadi 300, dan isi alasan **Salah baca meter pompa, seharusnya 300 L**.",
          "Stok tangki naik 30 L. Di kartu stok terlihat baris koreksi +330 dan baris baru −300.",
          "Bila yang salah adalah unit atau tangkinya, caranya sama. Tidak perlu dihapus.",
        ]} />
      </CaseCard>

      <CaseCard id="kasus-4" number="4" title="Hour meter unit baru diganti" tags={["Peringatan HM"]}
        situation="Hour meter EX-002 diganti dan mulai lagi dari angka kecil. HM terakhir 12.480,0, sekarang tertera 6,5.">
        <Bullets items={[
          "Isi 6,5 sesuai meter. Muncul peringatan kuning bahwa HM lebih kecil dari pengisian terakhir.",
          "Tulis **Hour meter diganti tanggal 5 Februari** di Catatan, lalu [[Simpan]]. Peringatan tidak menghalangi.",
          "Beri tahu pengawas. Hitungan solar per jam unit itu di laporan tidak bisa dipakai untuk rentang yang memuat kedua meter.",
        ]} />
      </CaseCard>

      <CaseCard id="kasus-5" number="5" title="Pengisian kemarin lupa dicatat" tags={["Tanggal mundur"]}
        situation="Tanggal 6 Februari pagi petugas sadar pengisian EX-001 tanggal 5 pukul 16.00 belum dicatat. Sonding 5 Februari menunjukkan isi tangki lebih sedikit dari stok sistem.">
        <Bullets items={[
          "Buat Solar Keluar dengan tanggal 5 Februari dan jam 16:00, memakai HM/KM dan liter dari catatan lapangan.",
          "Stok sistem 5 Februari turun sebesar liter itu, sehingga selisih sondingnya mengecil.",
          "Bila EX-001 sudah diisi lagi sesudahnya, peringatan HM muncul karena dibandingkan dengan pengisian terbaru. Abaikan bila angkanya benar.",
        ]} />
      </CaseCard>
    </DocSection>
  );
}
