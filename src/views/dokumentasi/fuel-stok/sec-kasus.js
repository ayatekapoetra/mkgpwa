"use client";

import { Bullets, Calc, CaseCard, DocSection } from "../components";

export function SecKasus() {
  return (
    <DocSection id="kasus" number="8" title="Contoh kasus" intro="Kode tangki, nomor, dan angka di bawah ini rekaan.">
      <CaseCard id="kasus-1" number="1" title="Saldo tangki minus" tags={["Penerimaan belum diverifikasi"]}
        situation="Kartu saldo TK-02 merah: −640 L. Di lapangan tangkinya terisi, karena tadi pagi datang 5.000 L dari PT Contoh Energi.">
        <Bullets items={[
          "Buka kartu stok TK-02 hari ini. Ada beberapa baris Solar keluar, tetapi tidak ada baris Penerimaan.",
          "Di [Penerimaan](doc:fuel-penerimaan), dokumennya masih menunggu verifikasi. Minta verifikator memeriksanya.",
        ]} />
        <Calc rows={[["Saldo sebelum verifikasi", "−640 L"], ["Penerimaan diverifikasi", "+5.000 L"], ["Saldo sesudah verifikasi", "4.360 L", { bold: true }]]} />
      </CaseCard>

      <CaseCard id="kasus-2" number="2" title="Selisih 200 L yang terbawa tiga hari" tags={["Solar Keluar tidak tercatat"]}
        situation="Rekap sonding TK-01 menunjukkan selisih −200 L pada 5, 6, dan 7 Februari. Tanggal 4 Februari masih cocok.">
        <Bullets items={[
          "Hari pertama selisih adalah 5 Februari, jadi buka kartu stok 5 sampai 6 Februari.",
          "Catatan meter pompa memuat lima pengisian, sedangkan kartu stok hanya empat. Pengisian DT-101 200 L pukul 16.00 belum dicatat.",
          "Tambahkan di [Solar Keluar](doc:fuel-solar-keluar) dengan tanggal 5 Februari. Selisih ketiga hari itu hilang sekaligus.",
        ]} />
      </CaseCard>

      <CaseCard id="kasus-3" number="3" title="Saldo awal salah dan belum ada transaksi" tags={["Ubah saldo awal"]}
        situation="Saldo awal TK-03 tersimpan dari sonding 45 cm, padahal seharusnya 54 cm. Tera tangki 150 L per cm.">
        <Bullets items={["Buka tab [[Saldo Awal]], pilih TK-03, ganti sondingnya menjadi 54, lalu klik [[Ubah saldo awal]]."]} />
        <Calc rows={[["Sebelumnya: 45 cm × 150", "6.750 L"], ["Setelah diubah: 54 cm × 150", "8.100 L", { bold: true }]]} />
      </CaseCard>

      <CaseCard id="kasus-4" number="4" title="Saldo awal salah dan sudah terkunci" tags={["Opname"]}
        situation="Kesalahan yang sama baru ketahuan setelah TK-03 dipakai seminggu. Kotaknya bertulisan Terkunci.">
        <Bullets items={[
          "Jangan membuat transaksi buatan untuk menambah stok.",
          "Isi Sonding Tutup seperti biasa. Selisihnya akan terlihat kira-kira +1.350 L.",
          "Ajukan [Opname Solar](doc:fuel-opname) untuk hari itu dan jelaskan penyebabnya di catatan sonding. Setelah disetujui, stok sama dengan isi tangki.",
        ]} />
      </CaseCard>
    </DocSection>
  );
}
