"use client";

import { StockWalk } from "../visuals";
import { Callout, DocSection, DocTable, P, SubTitle } from "../components";

const ANGKA = { align: "right", mono: true };
const tebal = { bgcolor: "action.hover" };

export function SecBaca() {
  return (
    <DocSection id="baca" number="6" title="Cara membaca kartu stok">
      <SubTitle id="baca-contoh">6.1 Contoh satu hari</SubTitle>
      <P>Stok TK-01 pada 5 Februari 2027. Hari itu ada solar datang, satu pengisian yang liternya sempat salah ketik, satu transfer, dan satu opname.</P>
      <StockWalk title="Jalannya stok TK-01 tanggal 5 Februari 2027"
        desc="Saldo awal periode 3.000 liter, bertambah 5.000 liter dari penerimaan, berkurang 580 liter untuk unit, berkurang 2.000 liter karena transfer, dan berkurang 120 liter karena opname. Saldo akhir 5.300 liter."
        start={{ label: "Saldo awal periode", value: 3000 }}
        steps={[{ label: "Penerimaan", value: 5000 }, { label: "Solar keluar", value: -580 }, { label: "Transfer keluar", value: -2000 }, { label: "Opname", value: -120 }]}
        end={{ label: "Saldo akhir" }}
        note="Kotak bergaris putus-putus adalah pengurangan stok. Liter Solar keluar di gambar ini sudah yang benar." />
      <P>Di layar, hari yang sama tampil seperti ini:</P>
      <DocTable dense stack={false}
        columns={[
          { key: "jam", label: "Jam", mono: true }, { key: "sumber", label: "Sumber" }, { key: "ref", label: "Referensi", mono: true },
          { key: "masuk", label: "Masuk (L)", ...ANGKA }, { key: "keluar", label: "Keluar (L)", ...ANGKA }, { key: "saldo", label: "Saldo (L)", ...ANGKA },
        ]}
        rows={[
          { jam: "", sumber: "**Saldo awal periode**", ref: "", masuk: "", keluar: "", saldo: "**3.000,00**", _sx: tebal },
          { jam: "00.00", sumber: "Penerimaan", ref: "TR-2702-0003", masuk: "+5.000,00", keluar: "-", saldo: "8.000,00" },
          { jam: "08.15", sumber: "Solar keluar", ref: "SK-2702-0021", masuk: "-", keluar: "−850,00", saldo: "7.150,00" },
          { jam: "08.15", sumber: "Koreksi", ref: "SK-2702-0021", masuk: "+850,00", keluar: "-", saldo: "8.000,00" },
          { jam: "08.15", sumber: "Solar keluar", ref: "SK-2702-0021", masuk: "-", keluar: "−580,00", saldo: "7.420,00" },
          { jam: "14.30", sumber: "Transfer keluar", ref: "TRF-2702-0004", masuk: "-", keluar: "−2.000,00", saldo: "5.420,00" },
          { jam: "23.59", sumber: "OPNAME", ref: "OPN-2702-0002", masuk: "-", keluar: "−120,00", saldo: "5.300,00" },
          { jam: "", sumber: "**Total periode**", ref: "", masuk: "**5.850,00**", keluar: "**3.550,00**", saldo: "**5.300,00**", _sx: tebal },
        ]} />
      <P>Tiga baris SK-2702-0021 adalah satu pengisian yang sama. Semula tercatat 850 L, dibalik oleh baris Koreksi, lalu dicatat ulang 580 L. Yang benar-benar keluar hanya 580 L.</P>
      <Callout type="info" title="Total periode ikut menghitung koreksi">
        Total Masuk dan Keluar di contoh ini memuat 850 L yang salah dan pembaliknya. Saldonya tetap benar. Untuk jumlah pemakaian yang sudah bersih, pakai Mutasi Stok di [Laporan](doc:fuel-laporan).
      </Callout>

      <SubTitle id="baca-kolom">6.2 Arti tiap kolom</SubTitle>
      <DocTable
        columns={[{ key: "kolom", label: "Kolom", width: 190 }, { key: "arti", label: "Artinya" }]}
        rows={[
          { kolom: "**Saldo awal periode**", arti: "Saldo tepat sebelum tanggal [[Dari]]. Bukan saldo awal tangki, kecuali Anda melihat sejak hari pertama." },
          { kolom: "**Tanggal** dan **Jam**", arti: "Waktu kejadiannya, bukan waktu mengetik. Penerimaan dan saldo awal selalu 00.00, opname selalu 23.59, dan transfer tanpa jam 00.00. Urutan baris mengikuti waktu ini." },
          { kolom: "**Sumber**", arti: "Jenis kejadian. Hijau berarti menambah, abu-abu mengurangi, oranye koreksi." },
          { kolom: "**Referensi**", arti: "Nomor dokumen asalnya. Klik nomor berwarna untuk membuka dokumennya." },
          { kolom: "**Masuk (L)** dan **Keluar (L)**", arti: "Liter yang menambah atau mengurangi. Satu baris hanya punya salah satunya." },
          { kolom: "**Saldo (L)**", arti: "Saldo baris di atasnya, ditambah Masuk atau dikurangi Keluar. Merah berarti minus." },
          { kolom: "**Keterangan**", arti: "Penjelasan singkat. Di baris koreksi isinya alasan yang diketik orang yang mengubah, diawali kata **Pembalik**." },
          { kolom: "**Total periode**", arti: "Jumlah Masuk, jumlah Keluar, dan saldo terakhir pada rentang yang dipilih." },
        ]} />

      <SubTitle id="baca-jenis">6.3 Arti tiap jenis baris</SubTitle>
      <DocTable
        columns={[{ key: "jenis", label: "Sumber", width: 170 }, { key: "arah", label: "Stok", width: 130 }, { key: "arti", label: "Kejadiannya" }, { key: "ref", label: "Nomor", width: 150 }]}
        rows={[
          { jenis: "**Saldo awal**", arah: "Bertambah", arti: "Isi tangki pada hari pertama stoknya dicatat.", ref: "SA-TK-01-2702" },
          { jenis: "**Penerimaan**", arah: "Bertambah", arti: "Solar dari supplier, sebesar hasil sonding. Tampil setelah penerimaannya diverifikasi.", ref: "TR-2702-0003" },
          { jenis: "**Solar keluar**", arah: "Berkurang", arti: "Solar diisikan ke satu unit.", ref: "SK-2702-0021" },
          { jenis: "**Transfer masuk**", arah: "Bertambah", arti: "Solar datang dari tangki lain milik sendiri.", ref: "TRF-2702-0004" },
          { jenis: "**Transfer keluar**", arah: "Berkurang", arti: "Solar dipindahkan ke tangki lain milik sendiri. Nomor yang sama tampil di kartu stok tangki tujuan.", ref: "TRF-2702-0004" },
          { jenis: "**Terima dari mitra**", arah: "Bertambah", arti: "Solar dipinjam dari mitra, atau mitra mengembalikan pinjamannya.", ref: "TRF-2702-0005" },
          { jenis: "**Supply ke mitra**", arah: "Berkurang", arti: "Solar dipinjamkan ke mitra, atau dikembalikan ke mitra.", ref: "TRF-2702-0006" },
          { jenis: "**OPNAME**", arah: "Bisa keduanya", arti: "Stok disamakan dengan nilai sonding. Tidak ada barisnya bila selisihnya nol.", ref: "OPN-2702-0002" },
          { jenis: "**Koreksi**", arah: "Kebalikan baris lama", arti: "Membalik transaksi yang diubah atau dihapus, penerimaan yang verifikasinya dibatalkan, atau opname yang dibatalkan.", ref: "Sama dengan dokumen yang dikoreksi" },
        ]} />
    </DocSection>
  );
}
