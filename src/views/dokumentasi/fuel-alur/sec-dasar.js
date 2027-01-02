"use client";

import { StockWalk } from "../visuals";
import { Callout, DocSection, DocTable, P, SubTitle } from "../components";

export function SecStok() {
  return (
    <DocSection id="stok" number="6" title="Bagaimana stok dihitung">
      <P>Stok tangki adalah saldo awal ditambah semua solar masuk, dikurangi semua solar keluar. Setiap perubahan menjadi satu baris di kartu stok.</P>
      <StockWalk title="Contoh stok satu tangki dalam satu hari"
        desc="Stok awal 12.000 liter, bertambah 15.960 liter dari penerimaan, berkurang 9.350 liter untuk unit, dan berkurang 2.000 liter karena transfer. Stok akhir 16.610 liter."
        start={{ label: "Stok awal", value: 12000 }}
        steps={[{ label: "Penerimaan terverifikasi", value: 15960 }, { label: "Solar Keluar", value: -9350 }, { label: "Transfer keluar", value: -2000 }]}
        end={{ label: "Stok akhir" }}
        note="Kotak bergaris putus-putus adalah pengurangan stok." />
      <DocTable
        columns={[{ key: "kejadian", label: "Kejadian", width: 260 }, { key: "stok", label: "Akibat ke stok" }, { key: "kapan", label: "Berubah saat", width: 220 }]}
        rows={[
          { kejadian: "Penerimaan", stok: "Bertambah sebesar liter hasil sonding, bukan liter di surat jalan.", kapan: "Diverifikasi" },
          { kejadian: "Solar Keluar", stok: "Berkurang sebesar liter yang diisikan.", kapan: "Disimpan" },
          { kejadian: "Transfer", stok: "Berkurang di tangki asal dan bertambah di tangki tujuan.", kapan: "Disimpan" },
          { kejadian: "Opname", stok: "Disesuaikan dengan hasil sonding, bisa bertambah atau berkurang.", kapan: "Disetujui" },
          { kejadian: "Sonding Tutup", stok: "Tidak berubah. Sonding hanya membandingkan.", kapan: "-" },
        ]} />
      <Callout type="rule" title="Kartu stok tidak pernah dihapus">
        Bila transaksi diubah atau dihapus, sistem menambah baris koreksi yang membalik angka lama. Semua perubahan tetap bisa ditelusuri.
      </Callout>
    </DocSection>
  );
}

export function SecStatus() {
  return (
    <DocSection id="status" number="7" title="Arti status dokumen">
      <DocTable
        columns={[{ key: "dok", label: "Dokumen", width: 170 }, { key: "status", label: "Status", width: 220 }, { key: "arti", label: "Artinya" }]}
        rows={[
          { dok: "**Purchase Order**", status: "Draft", arti: "Belum diajukan dan masih bisa diubah. Belum punya nomor." },
          { dok: "", status: "Menunggu persetujuan", arti: "Sudah diajukan dan sudah punya nomor. Menunggu penyetuju." },
          { dok: "", status: "Disetujui", arti: "Bisa dicetak dan diterima solarnya. Perubahan harus lewat revisi." },
          { dok: "", status: "Ditolak", arti: "Perbaiki sesuai alasan penolakan, lalu ajukan lagi." },
          { dok: "**Penerimaan**", status: "Draft", arti: "Belum diajukan." },
          { dok: "", status: "Menunggu verifikasi", arti: "Sudah diajukan. Stok belum bertambah." },
          { dok: "", status: "Terverifikasi", arti: "Stok sudah bertambah dan BAST bisa dicetak." },
          { dok: "", status: "Ditolak", arti: "Perbaiki sesuai alasan, lalu ajukan lagi. Stok tidak berubah." },
          { dok: "**Opname**", status: "Menunggu", arti: "Stok belum disesuaikan." },
          { dok: "", status: "Disetujui", arti: "Stok sudah disamakan dengan hasil sonding." },
          { dok: "**Bulan**", status: "Ditutup", arti: "Transaksi bertanggal di bulan itu tidak bisa ditambah, diubah, atau dihapus." },
        ]} />
    </DocSection>
  );
}

export function SecIstilah() {
  return (
    <DocSection id="istilah" number="8" title="Istilah yang sering dipakai">
      <DocTable
        columns={[{ key: "kata", label: "Istilah", width: 200 }, { key: "arti", label: "Artinya" }]}
        rows={[
          { kata: "**Sonding**", arti: "Mengukur tinggi solar di dalam tangki, biasanya dengan tongkat ukur, dalam cm." },
          { kata: "**Tera**", arti: "Jumlah liter untuk setiap 1 cm tinggi solar. Contoh: tera 150 berarti 80 cm = 12.000 L." },
          { kata: "**Tabel kalibrasi**", arti: "Daftar pasangan cm dan liter untuk tangki yang bentuknya tidak rata." },
          { kata: "**Stok sistem**", arti: "Stok menurut catatan transaksi di aplikasi." },
          { kata: "**Selisih**", arti: "Hasil sonding dikurangi stok sistem. Minus berarti isi tangki lebih sedikit dari catatan." },
          { kata: "**Toleransi**", arti: "Batas selisih yang masih dianggap wajar." },
          { kata: "**Surat jalan (SJ)**", arti: "Dokumen pengiriman dari supplier yang mencantumkan liter yang dikirim." },
          { kata: "**BAST**", arti: "Berita acara serah terima, dicetak dari penerimaan yang sudah diverifikasi." },
          { kata: "**OAT**", arti: "Ongkos angkut solar per liter." },
          { kata: "**PBBKB**", arti: "Pajak bahan bakar kendaraan bermotor yang ikut ditagih supplier." },
          { kata: "**HM dan KM**", arti: "Angka jam kerja alat (hour meter) dan angka jarak tempuh (kilometer) di unit." },
          { kata: "**Fuel rate**", arti: "Standar pemakaian solar tiap model unit, sebagai pembanding di laporan efisiensi." },
          { kata: "**Mitra**", arti: "Pihak luar yang meminjam atau meminjamkan solar." },
        ]} />
      <SubTitle id="istilah-sonding">8.1 Dari cm menjadi liter</SubTitle>
      <P>Cara ukurnya dijelaskan di [Sonding Tutup](doc:fuel-sonding). Pengaturan tera dan tabel tangki ada di [Master Fuel](doc:fuel-master).</P>
    </DocSection>
  );
}
