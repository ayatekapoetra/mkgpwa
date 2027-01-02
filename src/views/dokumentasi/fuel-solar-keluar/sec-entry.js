"use client";

import { DocSection, Steps } from "../components";

export function SecEntry() {
  return (
    <DocSection id="entry" number="5" title="Langkah entry di lapangan" intro="Dikerjakan dari ponsel, di samping unit yang baru diisi.">
      <Steps steps={[
        { title: "Pastikan cabangnya benar", body: "Tangki yang tampil di form mengikuti cabang aktif. Bila salah, ganti di tab [[Cabang]]." },
        { title: "Klik + Solar Keluar, lalu Scan QR Unit", body: "Arahkan kamera ke label sampai kotak hijau muncul. Bila label tidak terbaca, ketik kode unitnya." },
        { title: "Cocokkan kotak hijau dengan unit di depan Anda", body: "Periksa kode, nama, dan HM/KM terakhirnya." },
        { title: "Periksa tanggal dan jam, lalu klik tangkinya", body: "Keduanya terisi waktu sekarang. Ubah bila solar diisikan lebih awal. Untuk pengisian dini hari, pakai tanggal kalendernya." },
        { title: "Isi HM/KM dan jumlah liter", body: "Salin HM/KM dari meter unit dan liter dari meter pompa. Periksa selisih HM yang muncul: masuk akal dengan lama unit bekerja?" },
        { title: "Klik pekerjaannya, lalu Simpan", body: "Baca tulisan kecil di dekat tombol untuk memastikan tangki dan liternya. Setelah [[Simpan]], Anda kembali ke daftar Solar Keluar. Daftar itu terbuka untuk tanggal hari ini, jadi ganti tanggalnya bila Anda mencatat pengisian kemarin." },
      ]} />
    </DocSection>
  );
}
