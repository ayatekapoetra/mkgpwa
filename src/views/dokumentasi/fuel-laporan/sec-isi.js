"use client";

import FormGuide from "../FormGuide";
import { Callout, DocSection, DocTable, P, SubTitle } from "../components";
import { FORMS } from "./data";

const Kolom = ({ rows }) => <DocTable dense columns={[{ key: "k", label: "Kolom atau kartu", width: 240 }, { key: "a", label: "Artinya" }]} rows={rows.map(([k, a]) => ({ k, a }))} />;

export function SecIsi() {
  return (
    <DocSection id="isi" number="4" title="Isi tiap laporan" intro="Setiap bagian menjelaskan pertanyaan yang dijawab, filter khususnya, dan arti angkanya.">
      <SubTitle id="isi-pembelian">4.1 Pembelian</SubTitle>
      <P>Menjawab: berapa liter dan rupiah yang dipesan ke tiap supplier, dan PO kredit mana yang perlu segera dibayar. Ada dua tabel: **Pembelian per supplier** dan **Daftar Purchase Order**.</P>
      <FormGuide id="pembelian" form={FORMS.pembelian} />
      <Kolom rows={[
        ["Volume (L) dan Qty (L)", "Liter yang dipesan di PO. Bukan liter yang sudah datang."],
        ["Nilai (Rp) dan Total (Rp)", "Total PO, sudah termasuk pajak dan ongkos yang diisi di PO."],
        ["PO Cash, PO Kredit", "Jumlah PO tanpa tempo bayar dan dengan tempo bayar. Kolom Nilai Cash dan Nilai Kredit memakai pembagian yang sama."],
        ["Harga/L (Rp)", "Harga akhir per liter setelah pajak dan ongkos. Bukan harga dasarnya."],
        ["Jatuh tempo", "Sisa hari sampai tempo bayar, misalnya **20 hari lagi**, **Hari ini**, atau **Overdue 3 hari**. Isinya **Cash** bila tanpa tempo, dan **Belum diterima** bila solarnya belum datang. Lihat [cara menghitungnya](doc:#hitung-tempo)."],
        ["Persetujuan", "Status PO: DRAFT, MENUNGGU, DISETUJUI, atau DITOLAK."],
        ["Status terima", "BELUM, SEBAGIAN, PENUH, atau DITUTUP. DITUTUP berarti sisa PO tidak akan dikirim lagi."],
      ]} />

      <SubTitle id="isi-penerimaan">4.2 Penerimaan</SubTitle>
      <P>Menjawab: berapa solar yang benar-benar masuk tangki, dan supplier mana yang sering kurang. Ada tiga tabel: **Penerimaan per supplier**, **Penerimaan per tangki**, dan **Daftar penerimaan**.</P>
      <FormGuide id="penerimaan" form={FORMS.penerimaan} />
      <Kolom rows={[
        ["Kedatangan", "Berapa kali solar datang. Di kartu, hanya yang sudah diverifikasi."],
        ["Surat jalan (L)", "Liter yang tertulis di surat jalan supplier."],
        ["Masuk (L)", "Liter yang masuk ke tangki dan menambah stok."],
        ["Selisih (L)", "Masuk dikurangi surat jalan. Angka minus berarti yang masuk kurang dari surat jalan."],
        ["Menunggu verifikasi", "Kartu ini menghitung penerimaan yang belum diperiksa orang kedua. Bila tidak 0, masih ada stok yang belum bertambah."],
        ["Status", "TERVERIFIKASI atau MENUNGGU. Penerimaan Draft dan Ditolak tidak pernah tampil di sini."],
      ]} />

      <SubTitle id="isi-keluar">4.3 Solar Keluar</SubTitle>
      <P>Menjawab: berapa solar yang dipakai, di hari apa, dari tangki mana, dan untuk pekerjaan apa. Ada tiga tabel: **Solar Keluar per pekerjaan**, **Solar Keluar harian per tangki**, dan **Rincian Solar Keluar**.</P>
      <FormGuide id="keluar" form={FORMS.keluar} />
      <Kolom rows={[
        ["AB (L), DT (L)", "Liter untuk alat berat dan dump truck. Lihat [bagian 3.5](doc:#form-abdt)."],
        ["Transaksi", "Jumlah catatan Solar Keluar, bukan jumlah unit."],
        ["Hari operasional", "Hari yang dipakai laporan. Bisa satu hari lebih awal dari kolom Tanggal untuk pengisian dini hari."],
        ["Tanggal, Jam", "Waktu pengisian yang dicatat petugas."],
        ["Nomor", "Nomor SK. Klik untuk membuka rinciannya."],
      ]} />
      <Callout type="info" title="Rincian di layar paling banyak 2.000 baris">
        Baris totalnya tetap menghitung semua transaksi. Untuk daftar lengkap, pakai [[Unduh Excel]] atau persempit tanggalnya.
      </Callout>

      <SubTitle id="isi-mutasi">4.4 Mutasi Stok</SubTitle>
      <P>Menjawab: kenapa stok tangki bertambah atau berkurang. Angkanya sama dengan [kartu stok](doc:fuel-stok), hanya dijumlahkan. Tabelnya **Mutasi Stok per tangki**, ditambah **Mutasi Stok harian** bila Tampilan diisi Harian. Klik kode tangki untuk membuka kartu stoknya pada tanggal yang sama.</P>
      <FormGuide id="mutasi" form={FORMS.mutasi} />
      <Kolom rows={[
        ["Stok awal (L)", "Stok tepat sebelum hari pertama rentang dimulai."],
        ["Penerimaan", "Di tabel: liter dari penerimaan yang diverifikasi. Di kartu ringkasan: ditambah transfer masuk dan pinjaman dari mitra."],
        ["Transfer masuk, Transfer keluar", "Pemindahan antar tangki sendiri. Bila tangki asal dan tujuan sama-sama tampil, totalnya saling menghapus."],
        ["Terima mitra, Supply mitra", "Solar yang dipinjam dari mitra, dan yang dipinjamkan ke mitra."],
        ["Solar Keluar", "Solar yang diisikan ke unit."],
        ["Saldo awal/koreksi lain", "Saldo awal tangki dan selisih dari [opname](doc:fuel-opname) yang disetujui. Bisa minus."],
        ["Stok akhir (L)", "Stok awal + Penerimaan + Transfer masuk + Terima mitra - Solar Keluar - Transfer keluar - Supply mitra + Saldo awal/koreksi lain."],
      ]} />
      <P>Hanya tangki aktif yang dihitung. Bila sebuah tangki dinonaktifkan saat stoknya belum nol, stok akhir di sini berbeda dengan di [Tutup Bulan Solar](doc:fuel-tutup-bulan).</P>

      <SubTitle id="isi-mitra">4.5 Utang/Piutang Mitra</SubTitle>
      <P>Menjawab: selama rentang itu, siapa yang lebih banyak meminjam. Ada dua tabel: **Utang/Piutang per mitra** dan **Rincian transaksi mitra**. Satuannya liter, bukan rupiah.</P>
      <FormGuide id="mitra" form={FORMS.mitra} />
      <Kolom rows={[
        ["Terima / utang (L)", "Solar yang diterima dari mitra. Anda berutang sebanyak ini."],
        ["Supply / piutang (L)", "Solar yang diberikan ke mitra. Mitra berutang sebanyak ini."],
        ["Bersih (L)", "Supply dikurangi terima. Plus berarti mitra yang berutang, minus berarti Anda yang berutang."],
        ["Posisi", "Kesimpulan dari kolom Bersih: Piutang, Utang, atau Seimbang."],
      ]} />
      <Callout type="warning" title="Ini bukan saldo sejak awal">
        Laporan hanya menjumlahkan transfer di dalam rentang tanggal. Untuk saldo sejak awal, lihat kartu mitra di layar Transfer, yang dijelaskan di [panduan Transfer](doc:fuel-transfer#stok-mitra).
      </Callout>

      <SubTitle id="isi-efisiensi">4.6 Efisiensi Unit</SubTitle>
      <P>Menjawab: unit mana yang memakai solar lebih banyak dari standarnya. Alat berat dinilai per jam kerja, dump truck dinilai per ritase, jadi tabelnya dipisah.</P>
      <FormGuide id="efisiensi" form={FORMS.efisiensi} />
      <Kolom rows={[
        ["Pengisian", "Berapa kali unit diisi solar dalam rentang."],
        ["HM/KM awal, HM/KM akhir", "Angka HM atau KM terkecil dan terbesar dari pengisian dalam rentang."],
        ["Jam/KM pakai", "HM/KM akhir dikurangi awal."],
        ["Ritase", "Khusus DT: jumlah ritase produksi unit itu selama rentang."],
        ["Satuan", "L/jam untuk unit ber-HM, L/km untuk unit ber-KM, L/ritase untuk DT."],
        ["Aktual", "Pemakaian sebenarnya: solar dibagi jam, kilometer, atau ritase."],
        ["Standar", "Angka dari tab Fuel Rate di [Master Fuel](doc:fuel-master), sesuai model unitnya."],
        ["Efektivitas (%)", "Standar dibagi aktual. 100% berarti sesuai standar atau lebih hemat. Makin kecil, makin boros."],
        ["Solar tidak efektif (L)", "Liter yang terpakai di atas standar. Nol bila unitnya hemat."],
        ["Unit tanpa standar/pembanding", "Kartu ini menghitung unit yang tidak bisa dinilai: standarnya belum diisi, HM-nya tidak bertambah, atau tidak punya ritase."],
      ]} />
      <P>Unit ber-KM, seperti kendaraan ringan, hanya punya angka Aktual. Fuel Rate belum menyediakan standar per kilometer.</P>

      <SubTitle id="isi-pit">4.7 Pemakaian per Pit</SubTitle>
      <P>Menjawab: solar habis untuk material apa dan di pit mana. Ada dua tabel: **Pemakaian solar per material** dan **Pemakaian solar per material × pit**. Pit yang dipakai adalah pit asal ritase.</P>
      <FormGuide id="pit" form={FORMS.pit} />
      <Kolom rows={[
        ["Teralokasi ke material/pit (L)", "Solar yang bisa dihubungkan dengan ritase."],
        ["Tanpa ritase (L)", "Solar unit yang tidak punya ritase pada hari pengisiannya, misalnya kendaraan ringan atau unit yang sedang tidak berproduksi."],
        ["DT (L), AB (L)", "Bagian solar dump truck dan alat berat untuk material itu."],
        ["Ritase DT", "Jumlah ritase dump truck. Pakai kolom ini untuk menghitung ritase, bukan kartu Ritase."],
        ["L/ritase DT", "Solar DT dibagi Ritase DT."],
        ["Ritase (kartu dan tabel kedua)", "Di kartu dan di baris Total, ritase sisi DT dan sisi AB dijumlahkan. Satu ritase bisa terhitung dua kali: sekali untuk dump truck, sekali untuk excavator yang memuatnya."],
      ]} />

      <SubTitle id="isi-sonding">4.8 Rekonsiliasi Sonding</SubTitle>
      <P>Menjawab: tangki mana yang sering selisih, dan hari apa yang tidak disonding. Ada dua tabel: **Rekonsiliasi Sonding per tangki** dan **Rincian harian Sonding Tutup**. Klik kode tangki untuk membuka rekap sondingnya.</P>
      <FormGuide id="sonding" form={FORMS.sonding} />
      <Kolom rows={[
        ["Hari wajib", "Jumlah hari yang seharusnya disonding. Dihitung sejak saldo awal tangki, atau sejak tanggal wajib sonding bila sudah diatur. Hari yang belum waktunya diisi tidak dihitung."],
        ["OK", "Hari yang selisihnya masih dalam toleransi."],
        ["SELISIH", "Hari yang selisihnya melewati toleransi."],
        ["Belum sonding", "Hari wajib yang tidak ada pengukurannya."],
        ["Selisih (L)", "Hasil sonding dikurangi stok sistem. Minus berarti isi tangki lebih sedikit dari catatan."],
        ["Selisih bersih (L)", "Jumlah semua selisih. Selisih plus dan minus saling mengurangi, jadi angka kecil belum tentu berarti rapi."],
        ["Selisih terbesar (L)", "Selisih harian yang paling jauh dari nol, plus atau minus. Kolom di sebelahnya menunjukkan tanggalnya."],
        ["% OK", "Hari OK dibagi Hari wajib. Hari yang tidak disonding ikut menurunkan angkanya."],
        ["Toleransi (L)", "Batas selisih yang masih dianggap wajar, dihitung dari persen toleransi dikali kapasitas tangki. Lihat [Sonding Tutup](doc:fuel-sonding)."],
      ]} />
      <P>Bila muncul kotak biru **Sonding: (wajib belum aktif)**, tanggal wajib sonding belum diatur. Laporan tetap menghitung semua hari sejak saldo awal tangki.</P>
    </DocSection>
  );
}
