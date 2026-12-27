"use client";

import { Accordion, AccordionDetails, AccordionSummary, Box, Typography } from "@mui/material";
import { ArrowDown2 } from "iconsax-react";

import { DocSection, DocTable, Ui } from "../components";

const ERRORS = [
  { pesan: "Fitur Tutup Selisih Kirim belum aktif: jalankan ddl/p2pap001_tahap2.sql", sebab: "Tabel fitur belum dibuat di database server ini.", solusi: "Hubungi tim IT. Fitur aktif setelah skrip database P2P tahap 2 dijalankan." },
  { pesan: "Anda tidak memiliki akses Tutup Selisih Kirim.", sebab: "Akun Anda tidak punya hak lihat menu ini dan bukan usertype penyetuju.", solusi: "Minta admin memberi hak menu Warehouse › Tutup Selisih Kirim." },
  { pesan: "Tidak ada sisa DO / surat jalan yang terbuka untuk PT ini.", sebab: "Untuk PT dan tahap yang dipilih tidak ada baris yang masih bersisa.", solusi: "Periksa pilihan Tahap. Barang di surat jalan dipilih lewat tahap Surat jalan belum diterima, bukan tahap DO." },
  { pesan: "Item harus dari satu pemasok. / Satu dokumen tutup selisih hanya untuk satu pemasok", sebab: "Item yang dicentang berasal dari lebih dari satu pemasok.", solusi: "Buat satu dokumen per pemasok." },
  { pesan: "Alasan wajib diisi minimal 10 karakter", sebab: "Alasan terlalu pendek. Tombol Simpan draft juga nonaktif selama alasan kurang dari 10 karakter.", solusi: "Tulis kronologi singkat dan nomor berita acara." },
  { pesan: "Tanggal tutup selisih tidak boleh di masa depan", sebab: "Tanggal lebih dari hari ini (WITA).", solusi: "Isi tanggal kejadian/berita acara." },
  { pesan: "Setiap item wajib punya … dan qty > 0", sebab: "Ada baris yang dicentang dengan Qty tutup 0 atau kosong.", solusi: "Isi qty lebih dari 0, atau hilangkan centangnya." },
  { pesan: "Item …=… tidak bisa ditutup (sudah dikirim/diterima penuh, sudah ditutup, atau beda PT)", sebab: "Sejak daftar dimuat, baris itu sudah diterima penuh, sudah masuk dokumen tutup selisih lain, atau bukan milik PT yang dipilih.", solusi: "Tutup form, buka lagi supaya daftar terbaru dimuat." },
  { pesan: "Qty tutup … melebihi sisa … (nama barang)", sebab: "Qty tutup lebih besar dari Bisa ditutup. Saat persetujuan, pesan ini muncul bila sejak diajukan ada penerimaan atau penutupan lain atas baris yang sama.", solusi: "Saat membuat: turunkan qty. Saat menyetujui: tolak atau batalkan dokumen, lalu buat ulang dengan qty sesuai sisa terbaru." },
  { pesan: "Qty … melebihi qty DO …", sebab: "PO cara baru: qty diterima + qty ditutup untuk item PO itu akan melebihi qty yang sudah di-DO.", solusi: "Periksa penerimaan dan dokumen tutup selisih lain untuk item PO yang sama. Konsultasikan dengan akuntan bila angkanya tidak masuk akal." },
  { pesan: "Lampirkan berita acara sebelum diajukan", sebab: "Klik Ajukan sebelum ada lampiran.", solusi: "Unggah berita acara di bagian Lampiran, lalu Ajukan lagi." },
  { pesan: "Maksimal 10 lampiran", sebab: "Dokumen sudah punya lampiran sehingga total melebihi 10 file.", solusi: "Gabungkan beberapa halaman menjadi satu PDF." },
  { pesan: "Lampiran hanya bisa ditambah saat Draft/Diajukan", sebab: "Dokumen sudah Disetujui, Ditolak, atau Dibatalkan.", solusi: "Lampiran tidak bisa ditambah lagi. Simpan dokumen pendukung susulan di arsip keuangan." },
  { pesan: "Persetujuan tutup selisih kirim hanya untuk usertype …", sebab: "Usertype Anda bukan penyetuju (developer, administrator, keuangan, finance, akunting).", solusi: "Minta pengguna dengan usertype penyetuju." },
  { pesan: "Penyetuju tidak boleh pembuat atau pengaju dokumen ini", sebab: "Aturan maker-checker.", solusi: "Minta penyetuju lain." },
  { pesan: "Alasan wajib diisi", sebab: "Tolak atau Batalkan tanpa alasan, atau alasan kurang dari 5 karakter.", solusi: "Isi alasan." },
  { pesan: "Aksi tidak bisa dilakukan pada status …", sebab: "Status dokumen sudah berubah (misalnya sudah disetujui orang lain).", solusi: "Tutup jendela detail dan buka lagi untuk melihat status terbaru." },
  { pesan: "Data sudah diubah pengguna lain. Muat ulang lalu coba lagi.", sebab: "Ada pengguna lain yang memproses dokumen ini setelah jendela Anda dibuka.", solusi: "Tutup dan buka lagi dokumennya, periksa status, ulangi aksi bila masih perlu." },
  { pesan: "Transaksi pembelian PT ini sedang dikunci untuk migrasi akuntansi …", sebab: "Tim akuntansi sedang memindahkan data pembelian PT itu.", solusi: "Tunggu sampai migrasi selesai, lalu coba lagi." },
];

const FAQ = [
  { q: "Barangnya hanya terlambat. Perlu ditutup?", a: "Tidak. Tutup Selisih Kirim hanya untuk barang yang dipastikan tidak akan datang. Barang terlambat dibiarkan terbuka sampai diterima." },
  { q: "Boleh menutup sebagian saja?", a: "Boleh. Turunkan Qty tutup. Sisanya tetap terbuka dan bisa diterima atau ditutup belakangan." },
  { q: "Kenapa baris DO/surat jalan yang saya cari tidak muncul?", a: "Kemungkinan: PT atau Tahap yang dipilih salah; baris itu sudah diterima/dimuat penuh; sisanya sudah ada di dokumen tutup selisih lain (Draft, Diajukan, atau Disetujui); baris itu tidak terhubung ke item PO; atau baris itu lebih lama dari 300 baris terbaru yang ditampilkan." },
  { q: "Kalau dokumen ditolak atau dibatalkan, apakah qty-nya hilang?", a: "Tidak. Qty yang ditahan dokumen itu dilepas dan langsung bisa dipakai di dokumen baru." },
  { q: "Barang yang sudah ditutup ternyata datang. Bagaimana?", a: "Dokumen yang sudah disetujui tidak bisa dibatalkan, dan untuk PO cara baru penerimaan atas qty yang sudah ditutup akan ditolak sistem. Hubungi akuntan dan tim IT; koreksinya dilakukan lewat jurnal dan penyesuaian data, bukan dari layar ini." },
  { q: "Apa bedanya Klaim ke ekspedisi dan Klaim ke pemasok?", a: "Jurnalnya sama (11023 Piutang Pihak ke-3). Bedanya pada tindak lanjut: kepada siapa keuangan menagih ganti rugi. Disposisi tercatat di dokumen dan keterangan jurnal, jadi bisa ditelusuri." },
  { q: "Apakah PPN ikut ditutup?", a: "Tidak. Yang ditutup hanya DPP. PPN baru diakui saat Invoice Masukan dicatat, dan pemasok semestinya hanya menagih barang yang benar-benar diserahkan." },
  { q: "Apakah faktur pembelian atau hutang ke pemasok ikut berubah?", a: "Tidak otomatis. Tutup Selisih Kirim hanya menutup barang dalam perjalanan. Kalau ada sisa Utang Belum Ditagih untuk barang yang ditutup, akuntan yang menyelesaikannya (lihat kasus 2)." },
  { q: "Saya punya hak menu dan usertype keuangan. Kenapa tombol Setujui tidak muncul?", a: "Karena Anda pembuat atau pengaju dokumen itu (maker-checker), atau statusnya bukan Diajukan." },
  { q: "Bisa mengubah draft?", a: <>Belum dari layar. Batalkan draft (<Ui>Batalkan</Ui>), lalu buat dokumen baru.</> },
  { q: "Apa arti kode SCL-2701-00003?", a: "SCL = Tutup Selisih Kirim (short close), 2701 = Januari 2027 (tahun-bulan tanggal kejadian), 00003 = nomor urut di bulan itu." },
];

export default function SecErrorFaq() {
  return (
    <>
      <DocSection id="error" number="8" title="Pesan error"
        intro="Pesan yang paling sering muncul, penyebab, dan cara mengatasinya. Tanda … berarti bagian pesan yang berisi data.">
        <DocTable dense maxWidth={1100}
          columns={[
            { key: "pesan", label: "Pesan", width: 300 },
            { key: "sebab", label: "Penyebab" },
            { key: "solusi", label: "Yang perlu dilakukan" },
          ]}
          rows={ERRORS.map((e) => ({ ...e, pesan: <Typography variant="body2" fontWeight={600}>{e.pesan}</Typography> }))}
        />
      </DocSection>

      <DocSection id="faq" number="9" title="Pertanyaan umum">
        <Box sx={{ maxWidth: 900 }}>
          {FAQ.map((f, i) => (
            <Accordion key={i} disableGutters variant="outlined" sx={{ "&:not(:last-of-type)": { borderBottom: 0 } }}>
              <AccordionSummary expandIcon={<ArrowDown2 size={16} />}>
                <Typography variant="subtitle1">{f.q}</Typography>
              </AccordionSummary>
              <AccordionDetails>
                <Typography variant="body2" component="div" sx={{ lineHeight: 1.7 }}>{f.a}</Typography>
              </AccordionDetails>
            </Accordion>
          ))}
        </Box>
      </DocSection>
    </>
  );
}
