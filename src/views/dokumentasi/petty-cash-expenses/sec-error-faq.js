"use client";

import { Accordion, AccordionDetails, AccordionSummary, Box, Typography } from "@mui/material";
import { ArrowDown2 } from "iconsax-react";

import { DocSection, DocTable, Ui } from "../components";

const ERRORS = [
  { pesan: "Total pengeluaran Rp … melebihi saldo kas kecil Rp …; kurang Rp …", sebab: "Muncul saat Ajukan. Total dokumen lebih besar dari saldo tersedia kas kecil (bagian 6).", solusi: "Isi kas kecil lewat Chasier › Transfer Bank-Kas minimal sebesar kekurangannya, tunggu jurnal transfernya tercatat, lalu Ajukan lagi. Draf tidak perlu dibuat ulang." },
  { pesan: "Saldo kas kecil dari mkgkeu tidak terbaca saat ini; pengajuan diteruskan tanpa pemeriksaan saldo.", sebab: "Peringatan, bukan error. mkgkeu tidak merespons atau kas belum aktif di mkgkeu.", solusi: "Pengajuan tetap tersimpan. Beri tahu akuntan bila peringatan ini terus muncul." },
  { pesan: "Kas kecil belum dipetakan ke akun mkgkeu (…)", sebab: "Kas kecil belum dihubungkan ke akun kas di mkgkeu.", solusi: "Minta akuntan memetakannya di mkgkeu Pengaturan › Mapping, lalu Ajukan lagi." },
  { pesan: "Foto nota wajib dilampirkan sebelum diajukan", sebab: "Belum ada lampiran.", solusi: "Unggah foto nota di detail dokumen." },
  { pesan: "Tanggal tidak boleh melewati hari ini", sebab: "Tanggal nota di masa depan (WITA).", solusi: "Isi tanggal sesuai nota." },
  { pesan: "Baris …: akun beban wajib dipilih / qty harus lebih dari nol (maks 3 desimal) / satuan wajib diisi / harga harus lebih dari nol", sebab: "Isian baris belum lengkap atau tidak valid.", solusi: "Lengkapi baris yang disebut. Qty tidak boleh memakai pemisah ribuan." },
  { pesan: "Baris …: hanya akun beban/biaya / akun tidak aktif / akun bukan milik bisnis ini", sebab: "Akun yang dipilih tidak boleh dipakai untuk pengeluaran kas kecil.", solusi: "Pilih akun beban aktif milik bisnis unit yang sama." },
  { pesan: "Baris …: akun belum punya kode akun KEU (alias)", sebab: "Akun mkgapp belum dihubungkan ke kode akun mkgkeu.", solusi: "Minta akuntan mengisi kode akun KEU di master COA, atau pilih akun lain." },
  { pesan: "Baris …: satuan \"…\" tidak ada di daftar satuan", sebab: "Satuan sudah dinonaktifkan dari daftar.", solusi: "Pilih satuan lain dari daftar." },
  { pesan: "Maksimal 50 baris / Minimal satu baris beban", sebab: "Jumlah baris di luar batas.", solusi: "Pecah menjadi beberapa dokumen, atau tambahkan minimal satu baris." },
  { pesan: "Divisi wajib dipilih / Divisi … tidak tersedia untuk bisnis unit ini", sebab: "PT MTK wajib memilih divisi.", solusi: "Pilih divisi yang tersedia." },
  { pesan: "Kas kecil tidak aktif / Kas kecil bukan milik bisnis ini / Cabang bukan milik bisnis ini", sebab: "Kas atau cabang tidak cocok dengan bisnis unit.", solusi: "Pilih ulang bisnis unit, kas, dan cabang." },
  { pesan: "Unit bisnis ini tidak menerima dokumen baru …", sebab: "Bisnis unit sudah ditutup untuk dokumen baru.", solusi: "Catat di bisnis unit yang disebut pada pesan." },
  { pesan: "Pengeluaran tidak dapat dikirim ke akuntansi (…)", sebab: "Bisnis unit tidak terhubung ke akuntansi.", solusi: "Hubungi tim akuntansi/IT." },
  { pesan: "Dokumen sudah diubah pengguna lain. Muat ulang halaman.", sebab: "Ada pengguna lain yang mengubah atau mengajukan dokumen ini setelah halaman Anda dibuka.", solusi: "Muat ulang, periksa isinya, ulangi aksi bila masih perlu." },
  { pesan: "Hanya dokumen Draft yang dapat diubah / diajukan / dihapus", sebab: "Dokumen sudah Diajukan atau Dibatalkan.", solusi: "Muat ulang halaman. Untuk koreksi dokumen Diajukan, gunakan Batalkan." },
  { pesan: "Lampiran hanya dapat diunggah saat Draft / Maksimal 10 lampiran", sebab: "Dokumen sudah diajukan, atau jumlah lampiran melebihi 10.", solusi: "Gabungkan beberapa foto menjadi satu PDF bila nota banyak." },
  { pesan: "Alasan pembatalan wajib diisi (min. 5 karakter)", sebab: "Alasan kosong atau terlalu pendek.", solusi: "Tulis alasan yang jelas." },
  { pesan: "Hanya dokumen Diajukan yang dapat dibatalkan; draf cukup dihapus", sebab: "Menekan Batalkan pada draf.", solusi: "Gunakan Hapus Draf." },
];

const FAQ = [
  { q: "Kenapa pengeluaran saya ditolak padahal uang di laci kas masih ada?", a: "Pemeriksaan memakai saldo di buku akuntansi (mkgkeu), bukan uang fisik. Kalau berbeda, berarti ada pengisian kas yang belum tercatat lewat Transfer Bank-Kas, saldo awal kas kecil belum diinput, atau ada pengeluaran yang belum dicatat. Laporkan ke akuntan supaya buku dan fisik dicocokkan." },
  { q: "Boleh menyimpan draf walaupun saldo kurang?", a: "Boleh. Yang diblokir hanya Ajukan. Simpan draf dan nota dulu, isi kas, lalu ajukan." },
  { q: "Berapa lama setelah Transfer Bank-Kas saldo bertambah?", a: "Begitu jurnal transfer tercatat di mkgkeu (status Disetujui atau Posted), biasanya beberapa detik setelah transfer diajukan. Transfer lewat dana dalam perjalanan baru menambah kas setelah penerimaannya dikonfirmasi. Layar bisa terlambat hingga 1 menit; muat ulang halaman." },
  { q: "Apakah boleh memecah satu nota besar menjadi beberapa dokumen supaya lolos?", a: "Tidak. Total semua pengajuan tetap dihitung terhadap saldo yang sama, jadi pemecahan tidak membantu dan menyulitkan pemeriksaan. Isi kas kecil terlebih dahulu." },
  { q: "Kenapa tombol Ajukan abu-abu?", a: "Belum ada foto nota. Unggah minimal satu lampiran." },
  { q: "Kas kecil saya bertanda (belum dipetakan). Apa artinya?", a: <>Kas itu belum terhubung ke akun kas di mkgkeu, jadi jurnalnya tidak bisa dibuat. Draf boleh disimpan, tetapi baru bisa diajukan setelah akuntan memetakannya di mkgkeu <Ui>Pengaturan › Mapping</Ui>.</> },
  { q: "Akuntan menolak jurnal Petty Cash saya di mkgkeu. Bagaimana?", a: "Dokumen di mkgapp tetap berstatus Diajukan dan kas tetap berkurang. Minta pengguna dengan hak Validasi membatalkannya (saldo kas dikembalikan), lalu buat dokumen baru yang sudah diperbaiki." },
  { q: "Bisa memakai PPN atau PPh?", a: "Tidak. Petty Cash Expenses mencatat uang yang keluar sesuai nota tanpa perhitungan pajak. Pembelian yang perlu faktur pajak atau potongan PPh dicatat lewat Purchase Order atau Invoice Masukan." },
  { q: "Apa arti kode PCX3-2612-0001?", a: "PCX = Petty Cash Expenses, 3 = id bisnis unit, 2612 = Desember 2026 (tahun-bulan tanggal dokumen), 0001 = nomor urut di bulan itu." },
];

export default function SecErrorFaq() {
  return (
    <>
      <DocSection id="error" number="9" title="Pesan error"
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

      <DocSection id="faq" number="10" title="Pertanyaan umum">
        <Box sx={{ maxWidth: 860 }}>
          {FAQ.map((f, i) => (
            <Accordion key={i} disableGutters variant="outlined" sx={{ "&:not(:last-of-type)": { borderBottom: 0 } }}>
              <AccordionSummary expandIcon={<ArrowDown2 size={16} />}>
                <Typography variant="subtitle1">{f.q}</Typography>
              </AccordionSummary>
              <AccordionDetails sx={{ pt: 0 }}>
                <Typography variant="body1" component="div" color="text.secondary" sx={{ lineHeight: 1.7 }}>{f.a}</Typography>
              </AccordionDetails>
            </Accordion>
          ))}
        </Box>
      </DocSection>
    </>
  );
}
