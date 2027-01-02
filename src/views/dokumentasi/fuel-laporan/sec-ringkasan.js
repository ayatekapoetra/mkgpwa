"use client";

import Diagram from "../Diagram";
import { Bullets, Callout, DocSection, DocTable, P, SubTitle } from "../components";
import { DIAGRAMS } from "./data";

export function SecRingkasan() {
  return (
    <DocSection id="ringkasan" number="1" title="Apa itu Laporan Fuel"
      intro="Laporan Fuel berisi delapan laporan dalam satu layar. Angkanya dihitung langsung dari transaksi yang sudah dicatat, jadi tidak ada yang perlu diisi.">
      <SubTitle id="ringkasan-pilih">1.1 Mau tahu apa, buka laporan mana</SubTitle>
      <DocTable
        columns={[{ key: "tanya", label: "Mau tahu apa" }, { key: "buka", label: "Buka tab", width: 200 }, { key: "sumber", label: "Sumber datanya", width: 300 }]}
        rows={[
          { tanya: "Berapa solar yang dipesan bulan ini dan berapa nilainya?", buka: "[Pembelian](doc:#isi-pembelian)", sumber: "[Purchase Order](doc:fuel-purchase-order)" },
          { tanya: "PO kredit mana yang hampir atau sudah lewat jatuh tempo?", buka: "[Pembelian](doc:#isi-pembelian)", sumber: "Purchase Order dan penerimaannya" },
          { tanya: "Berapa solar yang benar-benar masuk, dan berapa kurangnya dari surat jalan?", buka: "[Penerimaan](doc:#isi-penerimaan)", sumber: "[Penerimaan](doc:fuel-penerimaan)" },
          { tanya: "Berapa solar yang dipakai, oleh unit apa, dan untuk pekerjaan apa?", buka: "[Solar Keluar](doc:#isi-keluar)", sumber: "[Solar Keluar](doc:fuel-solar-keluar)" },
          { tanya: "Stok tangki berubah karena apa saja?", buka: "[Mutasi Stok](doc:#isi-mutasi)", sumber: "[Kartu stok](doc:fuel-stok)" },
          { tanya: "Mitra mana yang meminjam atau meminjamkan solar?", buka: "[Utang/Piutang Mitra](doc:#isi-mitra)", sumber: "[Transfer](doc:fuel-transfer) dengan mitra" },
          { tanya: "Unit mana yang boros?", buka: "[Efisiensi Unit](doc:#isi-efisiensi)", sumber: "Solar Keluar, standar di Fuel Rate, dan ritase produksi" },
          { tanya: "Solar habis di pit mana dan untuk material apa?", buka: "[Pemakaian per Pit](doc:#isi-pit)", sumber: "Solar Keluar dan ritase produksi" },
          { tanya: "Tangki mana yang sering selisih atau tidak disonding?", buka: "[Rekonsiliasi Sonding](doc:#isi-sonding)", sumber: "[Sonding Tutup](doc:fuel-sonding)" },
        ]} />

      <SubTitle id="ringkasan-sumber">1.2 Dari mana angka pemakaian berasal</SubTitle>
      <P>Tiga laporan memakai catatan Solar Keluar yang sama. Satu catatan yang salah mengubah ketiganya, jadi perbaiki di Solar Keluar, bukan di laporan.</P>
      <Diagram data={DIAGRAMS.sumber} />

      <SubTitle id="ringkasan-bukan">1.3 Yang tidak ada di sini</SubTitle>
      <Bullets items={[
        "Biaya solar per unit atau per pekerjaan dalam rupiah. Itu dihitung akuntan di mkgkeu setelah [bulan ditutup](doc:fuel-tutup-bulan).",
        "Transaksi yang ditolak atau dihapus. Pengecualiannya PO yang ditolak, yang bisa dilihat lewat filter **Status PO**.",
        "Tombol untuk mengubah data. Klik nomor transaksi di tabel untuk membuka sumbernya.",
      ]} />
    </DocSection>
  );
}

export function SecPeran() {
  return (
    <DocSection id="peran" number="2" title="Siapa melakukan apa">
      <DocTable
        columns={[{ key: "siapa", label: "Siapa", width: 190 }, { key: "tugas", label: "Yang dilakukan" }, { key: "tab", label: "Tab yang paling sering dipakai", width: 260 }]}
        rows={[
          { siapa: "**Admin fuel**", tugas: "Memeriksa transaksi kemarin setiap pagi dan mencari asal selisih stok.", tab: "Solar Keluar, Mutasi Stok, Rekonsiliasi Sonding" },
          { siapa: "**Bagian pembelian**", tugas: "Memantau PO, kedatangan solar, dan tempo bayar.", tab: "Pembelian, Penerimaan" },
          { siapa: "**Pengawas lapangan**", tugas: "Mencari unit yang boros dan pemakaian per pit.", tab: "Efisiensi Unit, Pemakaian per Pit" },
          { siapa: "**Akuntan**", tugas: "Mencocokkan liter dan nilai pembelian, serta pinjaman dengan mitra.", tab: "Pembelian, Mutasi Stok, Utang/Piutang Mitra" },
        ]} />
      <Bullets items={[
        "Cukup hak akses **Lihat** di menu Laporan. Semua tab langsung terbuka, tidak ada izin terpisah per laporan.",
        "Cabang yang tampil hanya cabang yang diizinkan untuk Anda. Lihat [Cabang Fuel](doc:fuel-cabang).",
      ]} />
      <Callout type="info" title="Pilihan Supplier, Tangki, atau Mitra kosong">
        Isi ketiga filter itu diambil dari [Master Fuel](doc:fuel-master). Tanpa hak akses **Lihat** di menu Master, pilihannya hanya **Semua**. Laporannya tetap bisa dibuka.
      </Callout>
    </DocSection>
  );
}
