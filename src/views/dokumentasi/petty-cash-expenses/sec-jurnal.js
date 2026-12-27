"use client";

import { Calc, Callout, DocSection, DocTable, Journal, P, SubTitle } from "../components";

export default function SecJurnal() {
  return (
    <DocSection id="jurnal" number="7" title="Perhitungan dan jurnal"
      intro="Petty Cash Expenses tidak menghitung pajak. Nilai yang dicatat adalah uang yang benar-benar keluar dari kas kecil sesuai nota.">

      <SubTitle id="jurnal-hitung">7.1 Perhitungan</SubTitle>
      <Calc rows={[
        ["Subtotal baris", "Qty × Harga, dibulatkan ke sen"],
        ["Total dokumen", "Σ subtotal semua baris", { bold: true }],
      ]} />
      <P>
        Contoh: 2,5 liter × Rp 12.345,67 = Rp 30.864,175 → dibulatkan Rp 30.864,18. Total yang tampil di form sama persis dengan yang
        disimpan server dan yang dijurnal.
      </P>

      <SubTitle id="jurnal-bentuk">7.2 Jurnal di mkgkeu</SubTitle>
      <Journal title="Saat diajukan (status Disetujui, menunggu Post)"
        lines={[["Akun beban baris 1 (divisi dokumen)", "subtotal 1", "—"], ["Akun beban baris 2 (divisi dokumen)", "subtotal 2", "—"], ["    Akun kas kecil (hasil pemetaan kas)", "—", "total"]]} />
      <DocTable dense
        columns={[{ key: "h", label: "Hal", width: 230 }, { key: "ket", label: "Keterangan" }]}
        rows={[
          { h: "Jenis jurnal", ket: "Pembayaran kas (CASH_PAYMENT), selalu masuk berstatus Disetujui. Akuntan mem-post atau menolaknya di mkgkeu." },
          { h: "Entitas buku besar", ket: "PT MKG → buku MKG; PT MTK → buku MTK. Bisnis unit yang tidak terhubung ke akuntansi tidak bisa mengajukan Petty Cash." },
          { h: "Tanggal jurnal", ket: "Tanggal dokumen (tanggal nota)." },
          { h: "Akun debit", ket: "Akun beban yang dipilih di baris. Kode akun mkgkeu diambil dari kode akun KEU (alias) akun mkgapp; di mkgkeu akun itu harus bertipe beban." },
          { h: "Akun kredit", ket: "Akun kas yang dipetakan untuk kas kecil tersebut di mkgkeu (Pengaturan › Mapping)." },
          { h: "Divisi", ket: "Divisi dokumen dipasang pada baris beban (MKG selalu Rental; MTK sesuai pilihan)." },
          { h: "Keterangan", ket: <><i>Uraian (kode dokumen)</i>. Memo per baris: keterangan baris beserta qty, satuan, dan harga.</> },
          { h: "Penerima", ket: "Ikut dikirim sebagai pihak lawan (lainnya) bila diisi." },
        ]}
      />
      <Callout type="info" title="Tertahan karena pemetaan">
        Bila kode akun beban tidak ditemukan di mkgkeu, akunnya bukan akun beban, atau kas kecil belum dipetakan, jurnal tidak dibuat dan
        kiriman berstatus <i>Tertahan: perlu pemetaan akun di mkgkeu</i>. Setelah akuntan memperbaiki pemetaan, kiriman diproses ulang
        otomatis. Dokumen di mkgapp tetap Diajukan dan kas sudah berkurang.
      </Callout>

      <SubTitle id="jurnal-batal">7.3 Saat dibatalkan</SubTitle>
      <Journal title="Jurnal yang sudah di-post dibalik oleh mkgkeu"
        lines={[["Akun kas kecil", "total", "—"], ["    Akun beban per baris", "—", "subtotal"]]}
        note="Bila jurnal asal belum di-post, mkgkeu cukup menolaknya; tidak ada jurnal balik." />
    </DocSection>
  );
}
