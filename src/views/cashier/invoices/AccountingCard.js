"use client";

import { Alert, Chip, Stack, Typography } from "@mui/material";
import { Book1 } from "iconsax-react";

import { SectionCard } from "./components";
import { formatDateTime } from "./utils";

const EVENT_LABELS = {
  SALES_INVOICE_APPROVED: "Jurnal invoice (piutang & pendapatan)",
  SALES_INVOICE_CANCELLED: "Pembalik pembatalan invoice",
  AR_PAYMENT_RECEIVED: "Jurnal penerimaan",
  AR_PAYMENT_VOIDED: "Pembalik void pembayaran",
};

const STATUS_META = {
  PENDING: { label: "Menunggu dikirim", color: "default" },
  PROCESSING: { label: "Mengirim", color: "info" },
  DELIVERED: { label: "Terjurnal", color: "success" },
  FAILED: { label: "Gagal — dicoba ulang", color: "warning" },
  BLOCKED_MAPPING: { label: "Perlu mapping akun", color: "error" },
  DEAD_LETTER: { label: "Gagal permanen", color: "error" },
};

/** Status pengiriman jurnal invoice & pembayaran ke mkgkeu (dari integration_outbox OPS). */
export default function AccountingCard({ accounting, status }) {
  const events = accounting?.events || [];
  const afterApproval = ["APPROVED", "PARTIALLY_PAID", "PAID", "CLOSED", "CANCELLED"].includes(status);
  return (
    <SectionCard title="Jurnal Akunting" subtitle="Pengiriman ke mkgkeu" icon={<Book1 size={20} />}>
      <Stack spacing={1.25}>
        {accounting && accounting.enabled === false ? (
          <Alert severity="warning">Integrasi akunting tidak aktif (ACCOUNTING_INTEGRATION_ENABLED / ACCOUNTING_AR_ENABLED).</Alert>
        ) : null}
        {!afterApproval ? (
          <Typography variant="body2" color="text.secondary">
            Jurnal dibuat otomatis saat invoice disetujui, lalu saat pembayaran dicatat.
          </Typography>
        ) : !events.length ? (
          <Typography variant="body2" color="text.secondary">
            Belum ada jurnal terkirim untuk invoice ini.
          </Typography>
        ) : (
          events.map((ev) => {
            const meta = STATUS_META[ev.status] || { label: ev.status, color: "default" };
            const isPayment = ev.event_type.startsWith("AR_PAYMENT");
            return (
              <Stack key={ev.id} spacing={0.25} sx={{ pb: 1, borderBottom: "1px dashed", borderColor: "divider" }}>
                <Stack direction="row" justifyContent="space-between" alignItems="center" spacing={1}>
                  <Typography variant="body2" fontWeight={600}>
                    {EVENT_LABELS[ev.event_type] || ev.event_type}
                    {isPayment ? ` #${ev.document_id}` : ""}
                  </Typography>
                  <Chip size="small" color={meta.color} label={meta.label} />
                </Stack>
                <Typography variant="caption" color="text.secondary">
                  {ev.status === "DELIVERED" ? `Terkirim ${formatDateTime(ev.delivered_at)}` : `Dibuat ${formatDateTime(ev.created_at)} · percobaan ${ev.attempts}`}
                </Typography>
                {ev.message && ev.status !== "DELIVERED" ? (
                  <Typography variant="caption" color={meta.color === "error" ? "error" : "text.secondary"}>
                    {ev.message}
                  </Typography>
                ) : null}
              </Stack>
            );
          })
        )}
        {events.some((ev) => ev.status === "BLOCKED_MAPPING") ? (
          <Typography variant="caption" color="text.secondary">
            Perbaiki akun di mkgkeu (Pengaturan › Pemetaan, event AR_ROLE:&lt;peran&gt;) atau kode akun rekening bank di Master Akun Bank — event dikirim ulang otomatis.
          </Typography>
        ) : null}
      </Stack>
    </SectionCard>
  );
}
