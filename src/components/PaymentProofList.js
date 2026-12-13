"use client";

import Link from "next/link";
import moment from "moment";
import { Box, Chip, Stack, Tooltip, Typography } from "@mui/material";
import { DocumentText, ExportSquare } from "iconsax-react";

// Format yang bisa dirender browser; HEIC/HEIF ditampilkan sebagai tautan berkas.
const PREVIEWABLE = ["jpg", "jpeg", "png", "gif", "webp"];

const formatCurrency = (value) => `Rp ${Number(value || 0).toLocaleString("id-ID")}`;

const isPreviewable = (file) => {
  const ext = String(file?.datatype || file?.url?.split("?")[0].split(".").pop() || "").toLowerCase();
  return PREVIEWABLE.includes(ext);
};

/**
 * Daftar bukti bayar per pembayaran yang sudah lunas (dari be: `payment_proofs`).
 * Dipakai di detail Pengajuan Dana dan Purchase Order. Bentuk data:
 * [{ payment_id, kdbayar, trx_date, total, attachments: [{ id, url, name, datatype }] }]
 */
export default function PaymentProofList({ proofs = [] }) {
  return (
    <Stack spacing={1.5}>
      {proofs.map((payment) => (
        <Box key={payment.payment_id} sx={{ border: "1px solid", borderColor: "divider", borderRadius: 2, p: 1.5 }}>
          <Stack direction={{ xs: "column", sm: "row" }} justifyContent="space-between" alignItems={{ sm: "center" }} spacing={1} mb={1.25}>
            <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap" useFlexGap>
              <Typography
                component={Link}
                href={`/orders-payments/${payment.payment_id}`}
                variant="subtitle2"
                fontWeight={700}
                color="primary.main"
                sx={{ textDecoration: "none", display: "inline-flex", alignItems: "center", gap: 0.5 }}
              >
                {payment.kdbayar || `Pembayaran #${payment.payment_id}`}
                <ExportSquare size={14} />
              </Typography>
              <Chip size="small" color="success" label="Sudah Bayar" sx={{ height: 20, fontSize: 11 }} />
            </Stack>
            <Typography variant="caption" color="text.secondary">
              {payment.trx_date ? moment(payment.trx_date).format("DD MMM YYYY") : "-"} · {formatCurrency(payment.total)}
            </Typography>
          </Stack>

          <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
            {payment.attachments.map((file, index) => {
              const name = file.name || `Bukti ${index + 1}`;
              return isPreviewable(file) ? (
                <Tooltip key={file.id} title={`${name} · Buka berkas`}>
                  <Box
                    component="a"
                    href={file.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    sx={{
                      display: "block",
                      width: 96,
                      height: 72,
                      borderRadius: 1.5,
                      overflow: "hidden",
                      border: "1px solid",
                      borderColor: "divider",
                      "&:hover img": { transform: "scale(1.05)" },
                    }}
                  >
                    <Box
                      component="img"
                      src={file.url}
                      alt={name}
                      loading="lazy"
                      sx={{ width: "100%", height: "100%", objectFit: "cover", transition: "transform .2s ease" }}
                    />
                  </Box>
                </Tooltip>
              ) : (
                <Box
                  key={file.id}
                  component="a"
                  href={file.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  sx={{
                    display: "flex",
                    alignItems: "center",
                    gap: 0.75,
                    p: 0.85,
                    border: "1px solid",
                    borderColor: "divider",
                    borderRadius: 1.5,
                    color: "text.primary",
                    textDecoration: "none",
                    maxWidth: "100%",
                  }}
                >
                  <DocumentText size={17} />
                  <Typography variant="caption" noWrap>{name}</Typography>
                </Box>
              );
            })}
          </Stack>
        </Box>
      ))}
    </Stack>
  );
}
