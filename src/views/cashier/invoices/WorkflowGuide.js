"use client";

import { Box, Chip, Stack, Typography } from "@mui/material";
import { alpha, useTheme } from "@mui/material/styles";
import { InfoCircle, TickCircle } from "iconsax-react";

import { SectionCard } from "./components";

/** Penjelasan alur invoice dari Draft sampai Selesai; tahap saat ini ditandai dari `steps` backend. */
const GUIDE = [
  {
    key: "DRAFT",
    title: "Draft",
    who: "Pembuat invoice",
    body: [
      "Isi entitas, pelanggan, kode jasa, uraian, dan nilai invoice (DPP). PPN & PPh dihitung otomatis.",
      "Unggah lampiran pendukung (kontrak, BAST, timesheet, laporan produksi) dari panel Lampiran Pendukung.",
      "Khusus reimburse: unggah invoice pihak ketiga dan bukti bayar agar PPh menjadi 0%.",
      "Klik Ajukan bila data sudah lengkap.",
    ],
  },
  {
    key: "SUBMITTED",
    title: "Menunggu Persetujuan",
    who: "Approver (bukan pembuat)",
    body: [
      "Approver memeriksa nilai, pajak, dan lampiran, lalu klik Setujui atau Tolak (wajib alasan, invoice kembali ke Draft).",
      "Selama belum disetujui, pembuat dapat menarik pengajuan untuk diperbaiki.",
    ],
  },
  {
    key: "APPROVED",
    title: "Disetujui",
    who: "Sistem",
    body: [
      "Nomor invoice final terbit otomatis dan data invoice terkunci.",
      "Invoice siap dikirim ke pelanggan. Tahap berikutnya (faktur pajak, pembayaran, bukti potong) boleh dikerjakan dalam urutan apa pun.",
    ],
  },
  {
    key: "EFAKTUR",
    title: "Faktur Pajak",
    who: "Staf pajak",
    body: [
      "Terbitkan faktur pajak keluaran di Coretax, lalu klik Unggah di panel Faktur Pajak: isi nomor 17 digit, tanggal, masa SPT, dan file PDF.",
      "Bila nomor faktur diganti, status menjadi Faktur Pengganti.",
    ],
  },
  {
    key: "PAYMENT",
    title: "Pembayaran",
    who: "Finance / kasir",
    body: [
      "Klik Catat Pembayaran setiap ada dana masuk: tanggal, rekening penerima, nominal diterima, PPh yang dipotong pelanggan, dan biaya bank.",
      "Bila masih ada sisa tagihan, status menjadi Dibayar Sebagian; bila sisa 0, status menjadi Lunas.",
      "Salah catat? Gunakan Void (wajib alasan) lalu catat ulang.",
    ],
  },
  {
    key: "BUPOT",
    title: "Bukti Potong PPh",
    who: "Staf pajak",
    body: [
      "Setelah pelanggan mengirim bukti potong, klik Unggah di panel Bukti Potong PPh: nomor, tanggal, nominal PPh, dan file.",
      "Bila nominal berbeda lebih dari Rp1.000 dari PPh invoice, status menjadi Selisih — minta pembetulan ke pelanggan, lalu perbarui.",
    ],
  },
  {
    key: "CLOSED",
    title: "Selesai",
    who: "Otomatis",
    body: ["Invoice selesai otomatis begitu lunas, faktur pajak sudah terbit, dan bukti potong sudah diterima (tahap yang tidak berlaku dilewati)."],
  },
];

export default function WorkflowGuide({ steps = [], status }) {
  const theme = useTheme();
  const stateOf = Object.fromEntries(steps.map((s) => [s.key, s.state]));

  return (
    <SectionCard title="Panduan Alur Invoice" subtitle="Dari Draft hingga Selesai" icon={<InfoCircle size={20} />}>
      <Stack spacing={1.5}>
        {GUIDE.map((item, index) => {
          const state = stateOf[item.key] || "pending";
          const done = state === "done";
          const active = state === "active" && status !== "CANCELLED";
          const skipped = state === "skipped";
          return (
            <Stack
              key={item.key}
              direction="row"
              spacing={1.5}
              sx={{
                p: 1.25,
                borderRadius: 1.5,
                border: "1px solid",
                borderColor: active ? "primary.main" : "transparent",
                bgcolor: active ? alpha(theme.palette.primary.main, 0.06) : "transparent",
                opacity: skipped ? 0.55 : 1,
              }}
            >
              <Box
                sx={{
                  width: 26,
                  height: 26,
                  borderRadius: "50%",
                  flexShrink: 0,
                  display: "grid",
                  placeItems: "center",
                  fontSize: 12,
                  fontWeight: 700,
                  color: done ? "success.main" : active ? "primary.contrastText" : "text.secondary",
                  bgcolor: done ? alpha(theme.palette.success.main, 0.12) : active ? "primary.main" : "action.hover",
                }}
              >
                {done ? <TickCircle size={18} variant="Bold" /> : index + 1}
              </Box>
              <Box sx={{ minWidth: 0 }}>
                <Stack direction="row" spacing={0.75} alignItems="center" flexWrap="wrap" useFlexGap>
                  <Typography variant="subtitle2" fontWeight={700}>
                    {item.title}
                  </Typography>
                  {active ? <Chip size="small" color="primary" label="Tahap saat ini" /> : null}
                  {skipped ? <Chip size="small" variant="outlined" label="Tidak berlaku" /> : null}
                </Stack>
                <Typography variant="caption" color="text.secondary" display="block" mb={0.5}>
                  {item.who}
                </Typography>
                {item.body.map((line) => (
                  <Typography key={line} variant="caption" display="block" sx={{ lineHeight: 1.6 }}>
                    • {line}
                  </Typography>
                ))}
              </Box>
            </Stack>
          );
        })}
        <Box sx={{ p: 1.25, borderRadius: 1.5, bgcolor: alpha(theme.palette.error.main, 0.05) }}>
          <Typography variant="subtitle2" fontWeight={700} color="error.main">
            Pembatalan
          </Typography>
          <Typography variant="caption" display="block" sx={{ lineHeight: 1.6 }}>
            • Draft dapat dihapus. Invoice yang diajukan/disetujui dapat dibatalkan dengan alasan, selama belum ada pembayaran aktif.
          </Typography>
          <Typography variant="caption" display="block" sx={{ lineHeight: 1.6 }}>
            • Bila faktur pajak sudah terbit, batalkan juga fakturnya di Coretax. Nomor invoice yang dibatalkan tidak dipakai ulang.
          </Typography>
        </Box>
      </Stack>
    </SectionCard>
  );
}
