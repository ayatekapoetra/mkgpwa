"use client";

import { Calc, Callout, DocSection, DocTable, P, Steps, SubTitle } from "../components";

export function SecTelusur() {
  return (
    <DocSection id="telusur" number="7" title="Menelusuri selisih"
      intro="Selisih terlihat di Sonding Tutup: hasil sonding dikurangi stok sistem. Minus berarti isi tangki lebih sedikit dari catatan, plus berarti lebih banyak.">
      <SubTitle id="telusur-langkah">7.1 Langkahnya</SubTitle>
      <Steps steps={[
        { title: "Cari hari pertama selisihnya muncul", body: "Buka tab [[Rekap]] di [Sonding Tutup](doc:fuel-sonding). Transaksi yang tidak tercatat akan terbawa terus ke hari berikutnya, jadi penyebabnya ada di hari pertama, bukan di hari terakhir." },
        { title: "Buka kartu stok tangki itu untuk hari tersebut", body: "Isi [[Dari]] dengan hari itu dan [[Sampai]] dengan hari besoknya, supaya pengisian sebelum pukul 07.00 ikut terlihat." },
        { title: "Periksa solar yang masuk", body: "Setiap mobil tangki yang datang harus punya baris **Penerimaan**. Bila tidak ada, penerimaannya belum diverifikasi atau tanggalnya keliru." },
        { title: "Periksa solar yang keluar", body: "Hitung baris **Solar keluar** dan cocokkan dengan catatan meter pompa. Klik nomornya untuk melihat unit, liter, dan jamnya." },
        { title: "Periksa transfer dan koreksi", body: "Transfer harus tampil di kedua tangki. Baris **Koreksi** menunjukkan data yang pernah diubah; baca alasannya di kolom Keterangan." },
        { title: "Perbaiki di dokumen asalnya", body: "Ubah, hapus, atau tambahkan transaksi yang kurang. Saldo dan selisihnya dihitung ulang sendiri. Bila perubahan ditolak karena tangkinya sudah diopname atau bulannya sudah ditutup, opname atau bulan itu harus dibuka dulu." },
        { title: "Sudah lengkap tetapi masih selisih?", body: "Periksa ulang angka sondingnya. Bila angkanya memang benar, samakan stok lewat [Opname Solar](doc:fuel-opname)." },
      ]} />

      <SubTitle id="telusur-pola">7.2 Menebak penyebab dari pola selisih</SubTitle>
      <DocTable
        columns={[{ key: "pola", label: "Yang terlihat", width: 270 }, { key: "sebab", label: "Kemungkinan penyebab" }, { key: "cek", label: "Periksa" }]}
        rows={[
          { pola: "Minus sebesar satu pengisian, terbawa ke hari berikutnya", sebab: "Solar Keluar belum dicatat.", cek: "Catatan meter pompa hari itu." },
          { pola: "Plus sebesar satu pengisian", sebab: "Solar Keluar tercatat dua kali, atau sebenarnya diambil dari tangki lain.", cek: "Dua baris Solar keluar dengan liter yang sama." },
          { pola: "Plus dalam jumlah besar", sebab: "Solar yang datang belum diverifikasi.", cek: "Penerimaan yang masih menunggu verifikasi." },
          { pola: "Dua tangki selisih sama besar, satu plus dan satu minus", sebab: "Tangki salah dipilih, atau transfernya belum dicatat.", cek: "Solar Keluar dan Transfer kedua tangki." },
          { pola: "Selisih sebesar dua kali satu transfer mitra", sebab: "Jenis transfernya terbalik antara Supply ke mitra dan Terima dari mitra.", cek: "Rincian transfer itu." },
          { pola: "Selisih hari ini, lalu hilang sendiri besoknya", sebab: "Tanggal atau jam transaksi masuk ke hari operasional yang salah.", cek: "Pengisian di sekitar pukul 07.00 dan tanggal penerimaan." },
          { pola: "Kecil dan berubah-ubah", sebab: "Ketelitian tongkat ukur, permukaan solar yang belum tenang, atau meter pompa.", cek: "Batas toleransi dan cara mengukur di Sonding Tutup." },
        ]} />

      <SubTitle id="telusur-hari">7.3 Saldo kartu stok berbeda dengan stok sistem di Sonding</SubTitle>
      <P>Keduanya memakai data yang sama, tetapi batas harinya berbeda. Kartu stok memakai tanggal kalender. Sonding Tutup memakai hari operasional, yang baru berakhir pukul 06.59 besoknya. Contoh TK-01:</P>
      <Calc rows={[
        ["Saldo kartu stok akhir 5 Februari, sebelum opname", "5.420 L"],
        ["Solar Keluar 6 Februari pukul 03.00", "300 L", { minus: true }],
        ["Stok sistem di Sonding Tutup 5 Februari", "5.120 L", { bold: true }],
      ]} />
      <Callout type="tip" title="Cara cepat mencocokkan">
        Di kartu stok, lihat saldo pada baris terakhir sebelum pukul 07.00 tanggal berikutnya. Bila tidak ada penerimaan atau transfer tanpa jam di tanggal itu, angkanya sama dengan stok sistem di Sonding Tutup.
      </Callout>
    </DocSection>
  );
}
