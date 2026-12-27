"use client";

import { Accordion, AccordionDetails, AccordionSummary, Box, Typography } from "@mui/material";
import { ArrowDown2 } from "iconsax-react";

import { DocSection, DocTable, Ui } from "../components";

const ERRORS = [
  { pesan: "No invoice … sudah dipakai untuk pemasok/mitra ini (IVX…)", sebab: "Nomor invoice yang sama sudah tercatat untuk penagih yang sama di PT itu, dan invoice tersebut masih aktif. Kode di dalam kurung menunjukkan invoice yang sudah ada.", solusi: "Buka invoice dengan kode itu. Kalau memang sama, jangan dicatat lagi. Kalau berbeda, periksa ulang nomor yang diketik." },
  { pesan: "Faktur PO ini sudah punya Invoice Masukan aktif (IVX…)", sebab: "Faktur PO itu sudah dipakai Invoice Masukan lain yang belum ditolak/dibatalkan.", solusi: "Buka invoice yang disebut. Bila invoice itu salah, batalkan dulu, baru buat yang baru." },
  { pesan: "PO belum di-close / PO belum punya faktur pembelian aktif", sebab: "Invoice Masukan PO hanya untuk PO yang sudah selesai diterima dan di-close.", solusi: "Minta purchasing/gudang menyelesaikan penerimaan dan close PO." },
  { pesan: "Tanggal invoice tidak boleh sebelum tanggal PO di-close (…)", sebab: "Tgl invoice lebih awal dari tanggal PO ditutup di sistem.", solusi: "Periksa tanggal invoice. Kalau tanggal di dokumen memang lebih awal, hubungi purchasing karena tanggal close PO kemungkinan terlambat dicatat." },
  { pesan: "Baris …: qty ditagih … melebihi sisa yang bisa ditagih …", sebab: "Qty yang diketik lebih besar dari qty PO yang belum ditagih.", solusi: "Turunkan qty sesuai sisa. Kelebihan qty harus lewat PO tambahan atau Koreksi Faktur." },
  { pesan: "Selisih harga invoice dengan PO Rp … melebihi toleransi Rp 5; isi alasan …", sebab: "Harga ditagih berbeda dengan harga PO.", solusi: "Isi Alasan selisih harga minimal 10 karakter, atau perbaiki harga bila salah ketik." },
  { pesan: "PO memakai PPN tetapi invoice tanpa PPN", sebab: "Item PO ber-PPN, tapi pilihan PPN di invoice Tanpa PPN.", solusi: "Pilih Dengan PPN. Kalau invoice pemasok memang tanpa PPN, konfirmasi ke purchasing." },
  { pesan: "Subtotal invoice Rp … melebihi nilai Pengajuan Dana Rp …; revisi Pengajuan Dana terlebih dahulu", sebab: "Jenis Pengajuan Dana: jumlah baris (sebelum PPN) lebih besar dari nilai PD.", solusi: "Periksa qty dan harga. Kalau tagihan pemasok memang lebih besar, ajukan revisi PD atau PD tambahan dulu." },
  { pesan: "Faktur … sudah punya Invoice Masukan aktif (IVX…)", sebab: "Faktur PD itu sudah dipakai Invoice Masukan lain yang belum ditolak/dibatalkan.", solusi: "Buka invoice yang disebut. Bila invoice itu salah, batalkan dulu, baru buat yang baru." },
  { pesan: "Utang faktur … sudah diakui saat Verify PD (alur lama); bayar lewat kasir seperti biasa", sebab: "PD kredit itu diverifikasi sebelum jenis Pengajuan Dana aktif, jadi utangnya sudah dijurnal.", solusi: "Tidak perlu Invoice Masukan. Bayar fakturnya langsung di Orders Payments." },
  { pesan: "Pilih jenis wajib pajak pemasok (Badan/Perseorangan) bila memotong PPh", sebab: "Jenis Pengajuan Dana memotong PPh, tetapi Jenis WP pemasok kosong.", solusi: "Pilih Badan atau Perseorangan, lalu isi NPWP/NIK bila ada." },
  { pesan: "Faktur … (Pengajuan Dana kredit) belum punya Invoice Masukan yang disetujui …", sebab: "Muncul di Orders Payments. Faktur PD kredit ke pemasok baru bisa dibayar setelah invoice pemasoknya disetujui.", solusi: "Catat invoice pemasok di Invoice Masukan jenis Pengajuan Dana, ajukan, dan minta disetujui." },
  { pesan: "Item …: metode Kredit hanya untuk penerima Pemasok", sebab: "Muncul di form Pengajuan Dana. Metode Kredit dipilih untuk penerima karyawan atau lainnya.", solusi: "Pilih metode Tunai/Transfer, atau ganti penerima menjadi Pemasok." },
  { pesan: "Lampiran wajib belum ada: Scan invoice, Rekap timesheet", sebab: "Muncul saat Ajukan. Lampiran wajib belum diunggah.", solusi: "Unggah lampiran yang disebut di halaman detail, lalu Ajukan lagi." },
  { pesan: "Pembuat atau pengaju tidak boleh menyetujui invoice ini (maker-checker)", sebab: "Anda yang membuat atau mengajukan invoice ini.", solusi: "Minta user lain dengan hak Approve untuk menyetujui." },
  { pesan: "PPN hanya boleh untuk mitra PKP", sebab: "Mitra tercatat bukan PKP di Master Mitra Bisnis.", solusi: "Kalau mitra sebenarnya PKP, minta admin master memperbarui status PKP dan NPWP mitra." },
  { pesan: "Mitra memakai PPh default …; isi alasan bila tidak memotong PPh", sebab: "Invoice sewa, mitra punya setelan PPh, tapi dipilih Tanpa PPh.", solusi: "Pilih PPh sesuai setelan, atau isi Alasan tanpa PPh (misal ada SKB)." },
  { pesan: "Tarif PPh wajib diisi / Tarif PPh harus antara …", sebab: "PPh 4(2) dan PPh 21 tidak punya tarif bawaan.", solusi: "Isi Tarif PPh % sesuai objek pajak, dalam rentang yang diizinkan." },
  { pesan: "Selisih PPN dengan hasil hitung maksimal Rp 1.000", sebab: "PPN sesuai faktur pajak berbeda terlalu jauh dari hitungan.", solusi: "Periksa ulang DPP dan tarif. Selisih besar biasanya berarti ada baris yang salah, bukan pembulatan." },
  { pesan: "Baris …: unit bukan milik mitra / unit bukan unit eksternal / unit milik PT lain", sebab: "Unit yang dipilih tidak terdaftar atas nama mitra itu sebagai unit external di PT yang sama.", solusi: "Periksa data unit di master equipment: pemilik, group external, dan PT-nya." },
  { pesan: "Pilih rekening aktif milik mitra", sebab: "Mitra belum punya rekening aktif.", solusi: "Tambahkan rekening di Master › Mitra Bisnis." },
  { pesan: "Mitra bukan pemilik alat / Mitra bukan kreditur lain atau pemilik alat", sebab: "Kategori mitra tidak cocok dengan jenis invoice.", solusi: "Minta admin master menandai kategori mitra yang sesuai." },
  { pesan: "PT ini belum terhubung ke akuntansi …", sebab: "PT yang dipilih belum diaktifkan integrasinya ke mkgkeu.", solusi: "Pilih PT lain atau hubungi tim akuntansi/IT." },
  { pesan: "Akun kas/bank tidak boleh dipakai di baris invoice", sebab: "Akun debit yang dipilih adalah akun kas atau bank.", solusi: "Pilih akun beban yang sesuai." },
  { pesan: "Periode sewa wajib diisi / Rentang periode maksimal 93 hari", sebab: "Invoice sewa tanpa periode, atau periodenya lebih dari tiga bulan.", solusi: "Isi periode sesuai invoice. Tagihan lebih dari 93 hari dipecah per bulan." },
  { pesan: "Invoice sudah diubah pengguna lain. Muat ulang halaman.", sebab: "Ada user lain yang menyimpan atau memproses invoice ini setelah halaman Anda dibuka.", solusi: "Muat ulang halaman, periksa status terbaru, ulangi aksi bila masih perlu." },
  { pesan: "Invoice sudah memiliki pembayaran aktif; batalkan pembayaran terlebih dahulu", sebab: "Membatalkan invoice mitra yang sudah dibayar (termasuk pembayaran pending).", solusi: "Batalkan pembayarannya di Orders Payments dulu." },
  { pesan: "Faktur sudah dibayar sesudah Invoice Masukan disetujui; batalkan pembayaran terlebih dahulu", sebab: "Membatalkan invoice PO yang fakturnya sudah dibayar.", solusi: "Batalkan pembayarannya di Orders Payments dulu." },
  { pesan: "Qty ditagih melebihi qty yang sudah DO (sisa …)", sebab: "PO cara baru: qty yang ditagih lebih besar dari qty yang sudah diserahkan pemasok lewat Delivery Order (dikurangi yang sudah ditagih).", solusi: "Tagih sesuai qty yang sudah di-DO. Bila barang memang sudah diserahkan, minta logistik mencatat DO-nya dulu." },
  { pesan: "Sebagian nilai item ini sudah dibayar (sisa yang bisa ditagih Rp …); kurangi qty ditagih", sebab: "PO cara baru, faktur tunai: sebagian barang sudah dibayar kasir sebelum invoice dicatat.", solusi: "Kurangi qty ditagih sampai nilainya tidak melebihi sisa yang disebut." },
  { pesan: "Invoice sudah dibayar (utang usaha). Batalkan pembayaran lebih dulu.", sebab: "PO cara baru: membatalkan Invoice Masukan yang hutangnya sudah dibayar.", solusi: "Batalkan pembayarannya di Orders Payments dulu." },
  { pesan: "Nilai invoice lebih kecil dari pembayaran yang sudah tercatat atas faktur ini", sebab: "PO cara baru: total invoice lebih kecil dari yang sudah dibayar kasir atas faktur itu.", solusi: "Periksa nilai invoice. Bila benar lebih kecil, koordinasikan pengembalian dana dengan akuntan sebelum mencatat." },
];

const FAQ = [
  { q: "Apakah semua invoice PO wajib dicatat di Invoice Masukan?", a: "Ya, untuk invoice yang diterima dari pemasok. Invoice Masukan melengkapi faktur PO dengan nomor invoice pemasok, tanggal, dan jatuh tempo yang benar, serta menyimpan scan invoicenya. Tanpa itu, faktur dan buku hutang masih memakai data saat PO di-close, sehingga jatuh temponya bisa tidak sesuai invoice." },
  { q: "Kenapa PO yang saya cari tidak muncul?", a: "Ada tiga kemungkinan: PO belum di-close, PO belum punya faktur aktif, atau faktur PO itu sudah punya Invoice Masukan yang masih aktif (Draft, Menunggu Persetujuan, atau Disetujui). Untuk menemukan invoice yang sudah ada, buka daftar Invoice Masukan, pilih jenis Purchase Order, lalu cari dengan nama pemasok atau no invoice pemasok." },
  { q: "Kenapa Pengajuan Dana yang saya cari tidak muncul?", a: "Yang muncul hanya PD yang sudah diverifikasi, item ke penerima Pemasok bermetode Kredit, fakturnya belum lunas, dan belum punya Invoice Masukan aktif. PD kredit yang diverifikasi sebelum jenis Pengajuan Dana aktif juga tidak muncul, karena utangnya sudah diakui saat Verify; faktur seperti itu dibayar langsung lewat kasir." },
  { q: "Kenapa faktur Pengajuan Dana kredit tidak muncul di Orders Payments?", a: "Utang PD kredit ke pemasok baru diakui saat invoice resmi pemasok disetujui di Invoice Masukan jenis Pengajuan Dana. Sebelum itu faktur tidak ditampilkan di daftar bayar dan tidak bisa dibayar. Di detail Faktur Pembelian, tombol Kirim Ke Pembayaran nonaktif dan ada tautan Buat Invoice Masukan (faktur PD itu langsung terpilih di form) atau tautan ke Invoice Masukan yang sedang diproses. Setelah invoice disetujui, rencana pembayaran dibuat otomatis." },
  { q: "Pemasok mengirim dua invoice untuk satu PO. Bagaimana?", a: "Satu faktur PO saat ini hanya bisa punya satu Invoice Masukan aktif, jadi invoice kedua tidak bisa dicatat terpisah. Konsultasikan dengan akuntan sebelum mencatat." },
  { q: "Harga di invoice beda dengan PO. Apakah nilai hutang ikut berubah?", a: <>PO cara lama: tidak. Selisih hanya dicatat beserta alasannya; untuk mengubah nilai hutang, gunakan <Ui>Koreksi Faktur</Ui> di Faktur Pembelian. PO cara baru (utang saat DO): ya. Selisih ikut dijurnal dan nilai faktur PO menjadi nilai invoice (lihat kasus 2).</> },
  { q: "Bagaimana tahu PO saya memakai cara lama atau cara baru?", a: <>Bila form Invoice Masukan menampilkan kotak <Ui>Jurnal saat disetujui (utang diakui saat DO)</Ui>, PO itu memakai cara baru. Di halaman detail Faktur Pembelian, PO cara baru menampilkan panel <Ui>Utang diakui saat DO (posisi per item PO)</Ui>.</> },
  { q: "Apakah Invoice Masukan PO membuat jurnal?", a: "PO cara lama: tidak, hutangnya sudah dijurnal saat PO di-close. PO cara baru: ya. Saat DO, nilai barang dicatat sebagai Utang Belum Ditagih; saat invoice disetujui, mkgkeu memindahkannya ke akun hutang kategori pemasok (ditambah PPN dan selisih harga). Seperti jurnal integrasi lain, jurnal ini masuk berstatus Disetujui dan baru masuk buku besar setelah di-post akuntan di mkgkeu." },
  { q: "PO cara baru: kenapa invoice tidak bisa dicatat sebelum barang dikirim?", a: "Karena qty ditagih dibatasi qty yang sudah diserahkan pemasok lewat Delivery Order. Hutang diakui saat barang diserahkan. Bila pemasok meminta bayar di muka, kasir mencatatnya sebagai pembayaran DP (uang muka) di Orders Payments, dan DP itu dipotong otomatis saat Invoice Masukan disetujui." },
  { q: "Bolehkah mengajukan invoice sebelum faktur pajak diterima?", a: "Boleh. Unggah faktur pajak menyusul di halaman detail, termasuk setelah invoice disetujui. Untuk invoice mitra, PPN sementara dicatat di PPN Masukan - Pending sampai akuntan mencatat faktur pajaknya." },
  { q: "Saya pembuat invoice dan juga punya hak Approve. Kenapa tombol Setujui tidak muncul?", a: "Karena aturan maker-checker: pembuat dan pengaju tidak boleh menyetujui invoice yang sama. Minta rekan lain yang menyetujui." },
  { q: "Kenapa netto yang dibayar lebih kecil dari total invoice mitra?", a: "Karena PPh yang dipotong. PPh itu disetor perusahaan ke negara atas nama mitra; mitra menerima bukti potong sebagai gantinya." },
  { q: "Mitra tidak punya NPWP. Apa bedanya?", a: "Untuk PPh 23, tarif otomatis naik dari 2% menjadi 4%. Mitra perseorangan tanpa NPWP wajib punya NIK 16 digit di data mitra." },
  { q: "Unit mitra tidak muncul di pilihan Unit.", a: "Unit hanya muncul bila tercatat sebagai milik mitra itu, ber-group external, dan terdaftar di PT yang sama dengan invoice. Minta admin master equipment memperbaiki datanya." },
  { q: "Bagaimana membayar invoice mitra yang sudah disetujui?", a: <>Kasir membuka <Ui>Orders Payments</Ui>, memilih tipe penerima <b>Mitra</b>, memilih mitra dan PT, lalu memilih faktur. Nilai yang dibayar adalah sisa netto.</> },
  { q: "Invoice sudah disetujui tapi ternyata salah. Bisa diubah?", a: "Tidak bisa diubah. Batalkan (perlu hak Validasi, dan belum ada pembayaran), lalu buat invoice baru. Nomor invoice yang sama boleh dipakai lagi." },
  { q: "Apa arti kode IVX1-2612-0001?", a: "IVX adalah kode Invoice Masukan, angka 1 adalah id PT, 2612 berarti Desember 2026 (tahun-bulan pembuatan), dan 0001 nomor urut di bulan itu." },
];

export default function SecErrorFaq() {
  return (
    <>
      <DocSection id="error" number="8" title="Pesan error dan cara mengatasinya"
        intro="Pesan di bawah ditulis sama seperti yang muncul di layar. Tanda … diganti sistem dengan nomor atau angka yang sebenarnya.">
        <DocTable dense
          columns={[
            { key: "pesan", label: "Pesan", width: 300 },
            { key: "sebab", label: "Penyebab" },
            { key: "solusi", label: "Yang harus dilakukan" },
          ]}
          rows={ERRORS.map((e) => ({ ...e, pesan: <Typography variant="body2" fontWeight={600}>{e.pesan}</Typography> }))}
        />
      </DocSection>

      <DocSection id="faq" number="9" title="Pertanyaan yang sering muncul">
        <Box sx={{ maxWidth: 860 }}>
          {FAQ.map((f, i) => (
            <Accordion key={i} disableGutters variant="outlined" sx={{ "&:not(:last-of-type)": { borderBottom: 0 } }}>
              <AccordionSummary expandIcon={<ArrowDown2 size={16} />}>
                <Typography variant="subtitle1">{f.q}</Typography>
              </AccordionSummary>
              <AccordionDetails sx={{ pt: 0 }}>
                <Typography variant="body1" color="text.secondary" sx={{ lineHeight: 1.7 }}>{f.a}</Typography>
              </AccordionDetails>
            </Accordion>
          ))}
        </Box>
      </DocSection>
    </>
  );
}
