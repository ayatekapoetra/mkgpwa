"use client";

import { Bullets, Calc, CaseCard, DocSection } from "../components";

export function SecKasus() {
  return (
    <DocSection id="kasus" number="7" title="Contoh kasus" intro="Supplier, nomor PO, dan angka di bawah ini rekaan. Semua contoh memakai tarif yang sama dengan bagian 6.2.">
      <CaseCard id="kasus-1" number="1" title="Pesanan biasa memakai harga periode" tags={["Harga otomatis"]}
        situation="Tangki perlu diisi 10.000 L. Harga periode PT Contoh Energi untuk 1 sampai 14 Februari sudah ada di Master: harga dasar 15.000 dan OAT 500.">
        <Bullets items={[
          "Tanggal PO 5 Februari, supplier PT Contoh Energi. Harga dasar dan OAT terisi sendiri.",
          "Qty 10000, tanggal kirim 8 Februari, lalu [[Ajukan]]. PO mendapat nomor 1200-270012.",
          "Penyetuju mencocokkan total Rp 184.030.000 dengan surat harga, lalu klik [[Setujui]].",
          "Pembuat mengunduh PDF dan mengirimkannya ke supplier.",
        ]} />
      </CaseCard>

      <CaseCard id="kasus-2" number="2" title="Harga supplier berbeda dari harga periode" tags={["Harga ditimpa"]}
        situation="Untuk pesanan tanggal 12 Februari, supplier mengirim surat harga baru: harga dasar 15.200. Di Master masih 15.000.">
        <Bullets items={[
          "Pilih tanggal dan supplier lebih dulu, baru ganti harga dasar menjadi 15200. Muncul tulisan **diubah dari harga periode**.",
          "Lampirkan surat harga baru. Penyetuju tidak melihat tanda bahwa harga ditimpa, jadi lampiran ini yang dipakai untuk memeriksa.",
        ]} />
        <Calc rows={[["Total per liter dengan harga 15.000", "18.403,00"], ["Total per liter dengan harga 15.200", "18.641,00"], ["Total 10.000 L", "Rp 186.410.000", { bold: true }]]} />
      </CaseCard>

      <CaseCard id="kasus-3" number="3" title="Jumlah pesanan naik setelah PO disetujui" tags={["Revisi"]}
        situation="PO 1200-270012 sudah disetujui untuk 10.000 L. Sebelum solar dikirim, kebutuhan naik menjadi 12.000 L.">
        <Bullets items={[
          "Buka PO, klik [[Revisi]], ganti qty menjadi 12000, isi alasan revisi, lalu klik [[Ajukan Revisi]].",
          "Penyetuju melihat qty **12.000 L (sebelumnya 10.000 L)** dan total **Rp 220.836.000 (sebelumnya Rp 184.030.000)**.",
          "Setelah disetujui, unduh PDF baru yang bertanda (Rev. 1) dan kirim ulang ke supplier. Nomor PO-nya tetap sama.",
        ]} />
      </CaseCard>

      <CaseCard id="kasus-4" number="4" title="Revisi harga ditolak" tags={["Revisi ditolak"]}
        situation="Pembuat mengajukan revisi harga dasar menjadi 15.400 dan mengganti surat harga di lampiran. Penyetuju menolak karena harga itu baru berlaku minggu depan.">
        <Bullets items={[
          "PO kembali ke status Disetujui dengan harga 15.000. PO tidak menjadi Ditolak dan tidak perlu diajukan ulang.",
          "Surat harga yang baru dibuang dan surat harga lama kembali aktif.",
          "PO bisa langsung dipakai lagi untuk mencatat penerimaan. Alasan penolakan tetap terbaca di Riwayat.",
        ]} />
      </CaseCard>

      <CaseCard id="kasus-5" number="5" title="Sisa pesanan tidak dikirim lagi" tags={["Tutup PO"]}
        situation="Dari pesanan 10.000 L, penerimaan yang sudah diverifikasi 9.950 L. Supplier menyatakan tidak mengirim sisanya.">
        <Calc rows={[["Qty PO", "10.000 L"], ["Diterima (terverifikasi)", "9.950 L", { minus: true }], ["Sisa", "50 L", { bold: true }]]} />
        <Bullets items={[
          "Pastikan tidak ada penerimaan yang masih menunggu verifikasi untuk PO ini.",
          "Pengguna dengan hak Setujui di menu Penerimaan klik [[Tutup PO (alasan)]] dan menulis alasannya. Status terima menjadi Ditutup.",
          "Bila kemudian ada kiriman lagi, buat PO baru. PO yang ditutup tidak bisa dibuka kembali.",
        ]} />
      </CaseCard>
    </DocSection>
  );
}
