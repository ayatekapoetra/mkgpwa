"use client";

import { StockWalk } from "../visuals";
import { Callout, DocSection, DocTable, P, SubTitle } from "../components";

export function SecStok() {
  return (
    <DocSection id="stok" number="6" title="Pengaruh ke stok dan transaksi">
      <SubTitle id="stok-sesuai">6.1 Penyesuaian stok</SubTitle>
      <P>Selisih = nilai sonding − stock. Setelah disetujui, selisih itu ditulis sebagai satu baris Opname di kartu stok, sehingga stok penutupan hari itu sama dengan hasil ukur.</P>
      <StockWalk title="Opname TK-02 tanggal 28 Februari 2027"
        desc="Stok menurut sistem 3.200 liter. Hasil sonding 2.900 liter. Opname mengurangi stok 300 liter, sehingga stok penutupan 28 Februari menjadi 2.900 liter."
        start={{ label: "Stok sistem", value: 3200 }}
        steps={[{ label: "Opname", value: -300 }]}
        end={{ label: "Stok penutupan 28 Februari" }}
        note="Bila hasil ukur lebih banyak dari stok sistem, opname menambah stok. Bila sama, tidak ada baris yang ditulis, tetapi transaksinya tetap terkunci." />

      <SubTitle id="stok-sekarang">6.2 Stok sekarang ikut bergeser</SubTitle>
      <P>Opname biasanya disetujui beberapa hari setelah hari opname. Transaksi sesudahnya tetap berlaku, jadi stok hari ini tidak sama dengan hasil sonding, tetapi bergeser sebesar selisihnya.</P>
      <StockWalk title="Stok TK-02 saat opname 28 Februari disetujui tanggal 2 Maret"
        desc="Stok sistem 28 Februari 3.200 liter dikurangi opname 300 liter, dikurangi Solar Keluar 900 liter, ditambah transfer masuk 1.500 liter. Stok sekarang 3.500 liter, tanpa opname 3.800 liter."
        start={{ label: "Stok sistem 28 Februari", value: 3200 }}
        steps={[{ label: "Opname 28 Februari", value: -300 }, { label: "Solar Keluar 1 Maret", value: -900 }, { label: "Transfer masuk 1 Maret", value: 1500 }]}
        end={{ label: "Stok sekarang" }}
        note="Tanpa opname, stok sekarang tertulis 3.800 L padahal isi tangkinya 3.500 L." />

      <SubTitle id="stok-kunci">6.3 Yang terkunci setelah disetujui</SubTitle>
      <P>Kunci berlaku untuk tangki yang diopname, untuk transaksi pada hari opname dan semua hari sebelumnya. Tangki lain dan hari sesudahnya tidak terpengaruh.</P>
      <DocTable
        columns={[{ key: "apa", label: "Yang terkunci", width: 220 }, { key: "arti", label: "Artinya" }]}
        rows={[
          { apa: "Solar Keluar", arti: "Tidak bisa ditambah, diubah, atau dihapus. Solar Keluar sebelum pukul 07.00 dihitung sebagai hari operasional sebelumnya, jadi bisa ikut terkunci." },
          { apa: "Transfer", arti: "Sama seperti Solar Keluar. Cukup salah satu tangkinya yang sudah diopname." },
          { apa: "Penerimaan", arti: "Tidak bisa dibuat, diubah, diverifikasi, atau dibatalkan verifikasinya." },
          { apa: "Sonding Tutup", arti: "Hasil ukur tidak bisa diubah." },
          { apa: "Opname lain", arti: "Tidak bisa diajukan atau disetujui untuk hari yang sama atau lebih lama." },
        ]} />
      <P>Untuk mengoreksi transaksi yang terkunci: batalkan opnamenya, perbaiki transaksinya, lalu ajukan opname baru.</P>

      <SubTitle id="stok-akuntansi">6.4 Hubungannya dengan tutup bulan dan akuntansi</SubTitle>
      <P>Opname hanya mengubah liter dan tidak membuat jurnal. Selisihnya ikut dalam ringkasan [Tutup Bulan Solar](doc:fuel-tutup-bulan). Sejak integrasi akuntansi dinyalakan, nilai rupiahnya dihitung di mkgkeu dari ringkasan itu.</P>
      <Callout type="tip" title="Sebelum bulan ditutup">
        Selisih besar lebih mudah dijelaskan sekarang daripada setelah bulannya dikunci. Periksa semua opname hari terakhir yang selisihnya merah.
      </Callout>
    </DocSection>
  );
}
