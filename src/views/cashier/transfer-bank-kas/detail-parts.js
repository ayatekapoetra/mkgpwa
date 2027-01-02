"use client";

import { useState } from "react";
import { alpha, useTheme } from "@mui/material/styles";
import { Box, ButtonBase, IconButton, Paper, Stack, Typography } from "@mui/material";
import { Add, ArrowDown, ArrowRight, DocumentText, Trash } from "iconsax-react";

import { MONO, WalletIcon } from "./form-parts";
import { HISTORY_LABELS, OUTBOX_EVENT_LABELS, OUTBOX_LABELS, OUTBOX_TONE, STATUS_META, formatDate, formatDateTime, money, terbilang } from "./utils";

const NUM = { fontVariantNumeric: "tabular-nums" };
const paletteKey = (color) => (["success", "warning", "error", "info", "primary"].includes(color) ? color : null);

/** Status dokumen: titik warna + label (bukan chip penuh warna). */
export function StatusBadge({ status, label, meta = STATUS_META, testId = "trf-status" }) {
  const theme = useTheme();
  const key = paletteKey(meta[status]?.color);
  const main = key ? theme.palette[key].main : theme.palette.text.secondary;
  return (
    <Box component="span" data-testid={testId}
      sx={{ display: "inline-flex", alignItems: "center", gap: 0.75, px: 1, py: 0.25, borderRadius: 1, border: "1px solid", borderColor: alpha(main, 0.35), bgcolor: alpha(main, 0.08), color: key ? `${key}.dark` : "text.secondary" }}>
      <Box component="span" sx={{ width: 7, height: 7, borderRadius: "50%", bgcolor: main }} />
      <Typography component="span" variant="caption" fontWeight={600} color="inherit">{label || meta[status]?.label || status}</Typography>
    </Box>
  );
}

export function SubtleTag({ children, color }) {
  return (
    <Box component="span" sx={{ display: "inline-flex", alignItems: "center", px: 1, py: 0.25, borderRadius: 1, border: "1px solid", borderColor: color ? `${color}.main` : "divider", color: color ? `${color}.dark` : "text.secondary" }}>
      <Typography component="span" variant="caption" fontWeight={500} color="inherit">{children}</Typography>
    </Box>
  );
}

/** Kartu dompet di hero: jenis, nama, rekening, efek ke saldo, saldo kasir saat ini. */
function WalletCard({ side, wallet, amount, note }) {
  const type = wallet?.type || (side === "source" ? "BANK" : "KAS");
  return (
    <Box sx={{ border: "1px solid", borderColor: "divider", borderRadius: 1.5, p: 1.75, minWidth: 0, bgcolor: "background.paper" }}>
      <Stack direction="row" spacing={0.75} alignItems="center" color="text.secondary" mb={0.75}>
        <WalletIcon type={type} size={15} />
        <Typography variant="caption" fontWeight={600} color="text.secondary">{side === "source" ? "Dari" : "Ke"} · {type === "BANK" ? "Rekening bank" : "Kas"}</Typography>
      </Stack>
      <Typography variant="subtitle1" noWrap title={wallet?.name}>{wallet?.name || "—"}</Typography>
      <Typography variant="caption" color="text.secondary" component="div" noWrap sx={{ fontFamily: wallet?.rekening ? MONO : undefined, minHeight: 18 }}>
        {wallet?.rekening || (type === "BANK" ? "" : "Kas tunai")}
      </Typography>
      <Stack direction="row" justifyContent="space-between" alignItems="baseline" mt={1.25} spacing={1}>
        <Typography variant="caption" color="text.secondary" noWrap>{note}</Typography>
        <Typography variant="subtitle2" sx={{ ...NUM, color: amount > 0 && side === "target" ? "success.main" : "text.primary", whiteSpace: "nowrap" }}>
          {amount ? `${side === "source" ? "−" : "+"}${money(amount)}` : "—"}
        </Typography>
      </Stack>
      {wallet ? (
        <Typography variant="caption" color="text.secondary" component="div" sx={NUM}>Saldo kasir kini Rp {money(wallet.saldo)}</Typography>
      ) : null}
    </Box>
  );
}

/** Hero: nominal, terbilang, aliran sumber → tujuan. */
export function DetailHero({ doc, effect }) {
  return (
    <Box>
      <Typography variant="caption" color="text.secondary" component="div">Nominal transfer</Typography>
      <Typography sx={{ ...NUM, fontSize: { xs: "1.75rem", sm: "2rem" }, fontWeight: 600, lineHeight: 1.25, mt: 0.25 }}>Rp {money(doc.amount)}</Typography>
      <Typography variant="caption" color="text.secondary" component="div">{terbilang(doc.amount)}</Typography>
      <Box sx={{ display: "grid", gap: 1.5, mt: 2.5, alignItems: "center", gridTemplateColumns: { xs: "minmax(0, 1fr)", sm: "minmax(0, 1fr) auto minmax(0, 1fr)" } }}>
        <WalletCard side="source" wallet={doc.source} amount={effect.sourceOut} note={effect.feeSide === "SOURCE" ? `termasuk biaya Rp ${money(doc.fee_amount)}` : "dana keluar"} />
        <Stack alignItems="center" color="text.disabled">
          <Box sx={{ display: { xs: "none", sm: "inline-flex" } }}><ArrowRight size={18} /></Box>
          <Box sx={{ display: { xs: "inline-flex", sm: "none" } }}><ArrowDown size={18} /></Box>
        </Stack>
        <WalletCard side="target" wallet={doc.target} amount={effect.targetIn}
          note={effect.deferred ? (doc.in_date ? `diterima ${formatDate(doc.in_date)}` : "saat Konfirmasi Diterima") : effect.feeSide === "TARGET" ? `setelah biaya Rp ${money(doc.fee_amount)}` : "dana masuk"} />
      </Box>
    </Box>
  );
}

const STEP_TONE = { done: "primary.main", current: "warning.main", todo: "text.disabled", skipped: "text.disabled", error: "error.main" };

/** Penanda tahapan horizontal (vertikal di layar kecil). */
export function StatusStepper({ steps, ariaLabel = "Tahapan transfer" }) {
  if (!steps.length) return null;
  return (
    <Box component="ol" aria-label={ariaLabel} sx={{ listStyle: "none", m: 0, p: 0, display: "grid", gap: { xs: 1.25, sm: 0 }, gridTemplateColumns: { xs: "1fr", sm: `repeat(${steps.length}, minmax(0, 1fr))` } }}>
      {steps.map((s, i) => {
        const color = STEP_TONE[s.state];
        const filled = s.state === "done" || s.state === "error";
        return (
          <Box component="li" key={s.key} aria-current={s.state === "current" ? "step" : undefined} sx={{ position: "relative", pr: { sm: 1.5 } }}>
            <Stack direction={{ xs: "row", sm: "column" }} spacing={{ xs: 1.25, sm: 1 }} alignItems={{ xs: "flex-start", sm: "stretch" }}>
              <Stack direction="row" alignItems="center" sx={{ flexShrink: 0, pt: { xs: "3px", sm: 0 } }}>
                <Box sx={{ width: 12, height: 12, borderRadius: "50%", border: "2px solid", borderColor: color, bgcolor: filled ? color : "background.paper", flexShrink: 0 }} />
                {i < steps.length - 1 ? (
                  <Box sx={{ display: { xs: "none", sm: "block" }, flex: 1, height: 2, ml: 1, bgcolor: steps[i + 1].state === "done" || steps[i + 1].state === "error" ? "primary.light" : "divider" }} />
                ) : null}
              </Stack>
              <Box minWidth={0}>
                <Typography variant="caption" fontWeight={600} component="div" color={s.state === "todo" || s.state === "skipped" ? "text.disabled" : s.state === "error" ? "error.main" : "text.primary"}>
                  {s.label}
                </Typography>
                <Typography variant="caption" color="text.secondary" component="div">
                  {s.at ? formatDateTime(s.at) : s.state === "current" ? "Menunggu" : s.state === "skipped" ? "Tidak dilanjutkan" : "—"}
                </Typography>
              </Box>
            </Stack>
          </Box>
        );
      })}
    </Box>
  );
}

/** Kotak langkah berikutnya (berwarna sesuai status) dengan aksi utama. */
export function NextStep({ tone = "primary", title, children, action }) {
  const theme = useTheme();
  const main = tone === "default" ? theme.palette.text.secondary : theme.palette[tone].main;
  return (
    <Box sx={{ borderRadius: 1.5, border: "1px solid", borderColor: alpha(main, 0.3), bgcolor: alpha(main, 0.05), p: { xs: 1.75, sm: 2 } }}>
      <Stack direction={{ xs: "column", md: "row" }} spacing={2} alignItems={{ md: "center" }} justifyContent="space-between">
        <Box minWidth={0}>
          <Typography variant="subtitle2" sx={{ color: tone === "default" ? "text.primary" : `${tone}.dark` }}>{title}</Typography>
          <Box sx={{ mt: 0.5, color: "text.secondary", typography: "body2" }}>{children}</Box>
        </Box>
        {action ? <Box sx={{ flexShrink: 0 }}>{action}</Box> : null}
      </Stack>
    </Box>
  );
}

/** Butir syarat kecil di dalam NextStep. */
export function CheckLine({ ok, warn, children }) {
  const color = ok ? "success.main" : warn ? "warning.main" : "text.disabled";
  return (
    <Stack direction="row" spacing={1} alignItems="flex-start" mt={0.5}>
      <Box sx={{ width: 8, height: 8, borderRadius: "50%", bgcolor: color, position: "relative", top: "7px", flexShrink: 0 }} />
      <Typography variant="body2" color={warn ? "warning.dark" : "text.secondary"}>{children}</Typography>
    </Stack>
  );
}

/** Judul bagian di dalam kartu utama. */
export function Block({ title, caption, action, children, testId }) {
  return (
    <Box component="section" sx={{ px: { xs: 2, sm: 3 }, py: 2.5 }} data-testid={testId}>
      <Stack direction="row" justifyContent="space-between" alignItems="center" spacing={2} mb={1.75}>
        <Box minWidth={0}>
          <Typography variant="subtitle1">{title}</Typography>
          {caption ? <Typography variant="caption" color="text.secondary">{caption}</Typography> : null}
        </Box>
        {action}
      </Stack>
      {children}
    </Box>
  );
}

/** Pasangan label–nilai untuk rincian. */
export function InfoItem({ label, children, hint, span = 1, mono }) {
  return (
    <Box sx={{ gridColumn: { md: `span ${span}` }, minWidth: 0 }}>
      <Typography variant="caption" color="text.secondary" component="div">{label}</Typography>
      <Typography variant="body2" fontWeight={500} component="div" sx={{ mt: 0.25, wordBreak: "break-word", fontFamily: mono ? MONO : undefined }}>{children || "—"}</Typography>
      {hint ? <Typography variant="caption" color="text.secondary" component="div">{hint}</Typography> : null}
    </Box>
  );
}

export function InfoGrid({ children }) {
  return <Box sx={{ display: "grid", gap: 2, gridTemplateColumns: { xs: "repeat(2, minmax(0, 1fr))", md: "repeat(3, minmax(0, 1fr))" } }}>{children}</Box>;
}

/** Tabel mutasi saldo kasir + total bersih per dompet. */
export function MutationTable({ mutations, net }) {
  const cell = { py: 1, px: 1.25, borderBottom: "1px solid", borderColor: "divider", fontSize: "0.8125rem", verticalAlign: "top" };
  const amount = (v) => (
    <Box component="span" sx={{ ...NUM, fontWeight: 600, color: v < 0 ? "text.primary" : v > 0 ? "success.main" : "text.secondary", whiteSpace: "nowrap" }}>
      {v < 0 ? "−" : v > 0 ? "+" : ""}{money(Math.abs(v))}
    </Box>
  );
  return (
    <Box sx={{ border: "1px solid", borderColor: "divider", borderRadius: 1.5, overflow: "hidden" }}>
      <Box component="ul" sx={{ display: { xs: "block", sm: "none" }, listStyle: "none", m: 0, p: 0 }}>
        {mutations.map((m) => (
          <Box component="li" key={`${m.wallet}-${m.id}`} sx={{ px: 1.5, py: 1.25, borderBottom: "1px solid", borderColor: "divider" }}>
            <Stack direction="row" justifyContent="space-between" spacing={1} alignItems="baseline">
              <Stack direction="row" spacing={0.75} alignItems="center" minWidth={0}>
                <Box sx={{ color: "text.secondary", display: "inline-flex" }}><WalletIcon type={m.wallet} size={14} /></Box>
                <Typography variant="body2" fontWeight={500} noWrap>{m.wallet_name || "—"}</Typography>
              </Stack>
              {amount(m.amount)}
            </Stack>
            <Typography variant="caption" color="text.secondary" component="div" sx={{ mt: 0.25 }}>{formatDate(m.trx_date)} · {m.desc}</Typography>
          </Box>
        ))}
      </Box>
      <Box sx={{ overflowX: "auto", display: { xs: "none", sm: "block" } }}>
        <Box component="table" data-testid="trf-mutations" sx={{ width: "100%", minWidth: 520, borderCollapse: "collapse", "& td, & th": cell, "& th": { color: "text.secondary", fontWeight: 500, textAlign: "left", fontSize: "0.75rem", bgcolor: "action.hover" } }}>
          <thead>
            <tr><th style={{ width: 108 }}>Tanggal</th><th>Dompet</th><th>Keterangan</th><th style={{ textAlign: "right", width: 130 }}>Jumlah (Rp)</th></tr>
          </thead>
          <tbody>
            {mutations.map((m) => (
              <tr key={`${m.wallet}-${m.id}`}>
                <Box component="td" sx={NUM}>{formatDate(m.trx_date)}</Box>
                <td>
                  <Stack direction="row" spacing={0.75} alignItems="center" sx={{ whiteSpace: "nowrap" }}><Box sx={{ color: "text.secondary", display: "inline-flex" }}><WalletIcon type={m.wallet} size={14} /></Box><span>{m.wallet_name || "—"}</span></Stack>
                </td>
                <Box component="td" sx={{ color: "text.secondary" }}>{m.desc}</Box>
                <td style={{ textAlign: "right" }}>{amount(m.amount)}</td>
              </tr>
            ))}
          </tbody>
        </Box>
      </Box>
      <Stack direction="row" flexWrap="wrap" useFlexGap spacing={2.5} sx={{ px: 1.5, py: 1.25, bgcolor: "action.hover" }}>
        <Typography variant="caption" color="text.secondary">Bersih per dompet</Typography>
        {net.map((n) => (
          <Typography key={n.key} variant="caption" component="span">{n.name} {amount(n.total)}</Typography>
        ))}
      </Stack>
    </Box>
  );
}

const fileName = (f) => String(f?.url || "").split("?")[0].split("/").pop() || "Lampiran";
const isImage = (f) => /^(jpe?g|png|webp|gif)$/i.test(String(f?.datatype || "")) || /\.(jpe?g|png|webp|gif)(\?|$)/i.test(String(f?.url || ""));
export { fileName };

/** Thumbnail lampiran: gambar → pratinjau (klik untuk perbesar), PDF/lainnya → ikon yang membuka tab baru. */
function AttachmentThumb({ file, busy, onOpen, onRemove }) {
  const [broken, setBroken] = useState(false);
  const image = isImage(file) && !broken;
  return (
    <Stack spacing={0.5} minWidth={0}>
      <Box sx={{ position: "relative", aspectRatio: "4 / 3", border: "1px solid", borderColor: "divider", borderRadius: 1.5, overflow: "hidden", bgcolor: "action.hover" }}>
        {image ? (
          <Box component="button" type="button" onClick={onOpen} title="Perbesar" sx={{ p: 0, m: 0, border: 0, width: "100%", height: "100%", cursor: "zoom-in", bgcolor: "transparent" }}>
            <Box component="img" src={file.url} alt={fileName(file)} loading="lazy" onError={() => setBroken(true)} sx={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }} />
          </Box>
        ) : (
          <Box component="a" href={file.url} target="_blank" rel="noreferrer" title="Buka lampiran"
            sx={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 0.5, color: "text.secondary", textDecoration: "none" }}>
            <DocumentText size={32} />
            <Typography variant="caption" fontWeight={600}>{String(file.datatype || "file").toUpperCase()}</Typography>
          </Box>
        )}
        {onRemove ? (
          <IconButton size="small" color="error" disabled={busy} onClick={onRemove} aria-label="Hapus lampiran"
            sx={{ position: "absolute", top: 6, right: 6, bgcolor: "background.paper", border: "1px solid", borderColor: "divider", "&:hover": { bgcolor: "background.paper" } }}>
            <Trash size={15} />
          </IconButton>
        ) : null}
      </Box>
      <Typography variant="caption" color="text.secondary" noWrap title={fileName(file)}>{fileName(file)}</Typography>
      {file.created_at ? <Typography variant="caption" color="text.secondary" sx={{ mt: "-2px !important", opacity: 0.8 }}>{formatDateTime(file.created_at)}</Typography> : null}
    </Stack>
  );
}

/** Grid lampiran + petak "Tambah bukti". */
export function AttachmentGrid({ files, canAttach, busy, onAdd, onOpen, onRemove, testIdPrefix = "trf", addLabel = "Tambah bukti" }) {
  const theme = useTheme();
  return (
    <Box sx={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(150px, 1fr))", gap: 1.5 }} data-testid={`${testIdPrefix}-thumbs`}>
      {files.map((f) => (
        <AttachmentThumb key={f.id} file={f} busy={busy} onOpen={() => onOpen(f)} onRemove={canAttach ? () => onRemove(f) : null} />
      ))}
      {canAttach ? (
        <Stack spacing={0.5}>
          <ButtonBase onClick={onAdd} disabled={busy} data-testid={`${testIdPrefix}-attach`}
            sx={{ aspectRatio: "4 / 3", borderRadius: 1.5, border: "1.5px dashed", borderColor: "divider", color: "text.secondary", flexDirection: "column", gap: 0.75,
              "&:hover": { borderColor: "primary.main", color: "primary.main", bgcolor: alpha(theme.palette.primary.main, 0.04) } }}>
            <Add size={22} />
            <Typography variant="caption" fontWeight={600} color="inherit">{addLabel}</Typography>
            <Typography variant="caption" color="text.disabled">JPG, PNG, PDF · maks. 10 MB</Typography>
          </ButtonBase>
        </Stack>
      ) : null}
    </Box>
  );
}

/** Panel samping berjudul. */
export function SidePanel({ title, caption, children }) {
  return (
    <Paper variant="outlined" sx={{ borderRadius: 2, px: 2.5, py: 2.25 }}>
      <Typography variant="subtitle1">{title}</Typography>
      {caption ? <Typography variant="caption" color="text.secondary" component="div">{caption}</Typography> : null}
      <Box mt={1.75}>{children}</Box>
    </Paper>
  );
}

/** Status kiriman jurnal ke mkgkeu (integration_outbox). */
const trfDeliveredText = (eventType, docStatus) => {
  if (eventType === "CASH_TRANSFER_CANCELLED") return "Diterima akuntansi; jurnal transfer ditolak (belum diposting) atau dibalik";
  if (docStatus === "DIBATALKAN") return "Terkirim; jurnalnya kemudian dibatalkan";
  return OUTBOX_LABELS.DELIVERED;
};

export function AccountingEvents({
  events,
  status,
  labels = OUTBOX_LABELS,
  eventLabels = OUTBOX_EVENT_LABELS,
  tones = OUTBOX_TONE,
  deliveredText = trfDeliveredText,
  emptyText
}) {
  if (!events.length) {
    return (
      <Typography variant="body2" color="text.secondary">
        {emptyText || (status === "DRAFT" ? "Jurnal dikirim ke mkgkeu otomatis saat transfer diajukan." : status === "LEGACY" ? "Data lama tidak terhubung ke mkgkeu." : "Belum ada kiriman.")}
      </Typography>
    );
  }
  return (
    <Stack spacing={1.5}>
      {events.map((o) => {
        const tone = tones[o.status] || "info";
        return (
          <Stack key={o.event_type} direction="row" spacing={1.25} alignItems="flex-start">
            <Box sx={{ width: 8, height: 8, borderRadius: "50%", bgcolor: `${tone}.main`, mt: "6px", flexShrink: 0 }} />
            <Box minWidth={0}>
              <Typography variant="body2" fontWeight={600}>{eventLabels[o.event_type] || o.event_type}</Typography>
              <Typography variant="caption" component="div" color={tone === "error" ? "error.main" : tone === "warning" ? "warning.dark" : "text.secondary"}>
                {o.status === "DELIVERED" ? deliveredText(o.event_type, status) : labels[o.status] || o.status}
              </Typography>
              {o.updated_at ? <Typography variant="caption" color="text.secondary" component="div" sx={{ opacity: 0.8 }}>{formatDateTime(o.updated_at)}</Typography> : null}
              {o.last_error && o.status !== "DELIVERED" ? (
                <Typography variant="caption" color="error.main" component="div" sx={{ wordBreak: "break-word", mt: 0.25 }}>{o.last_error}</Typography>
              ) : null}
            </Box>
          </Stack>
        );
      })}
    </Stack>
  );
}

/** Riwayat dokumen sebagai garis waktu (terbaru di atas). */
export function HistoryTimeline({ histories, labels = HISTORY_LABELS }) {
  if (!histories.length) return <Typography variant="body2" color="text.secondary">Belum ada riwayat.</Typography>;
  return (
    <Box component="ol" sx={{ listStyle: "none", m: 0, p: 0 }}>
      {histories.map((h, i) => {
        const tone = h.action === "CANCEL" ? "error.main" : h.action === "SUBMIT" || h.action === "RECEIVE" ? "primary.main" : "text.disabled";
        return (
          <Stack component="li" key={h.id} direction="row" spacing={1.25}>
            <Stack alignItems="center" sx={{ width: 10, flexShrink: 0 }}>
              <Box sx={{ width: 8, height: 8, mt: "6px", borderRadius: "50%", bgcolor: tone }} />
              {i < histories.length - 1 ? <Box sx={{ flex: 1, width: "1px", bgcolor: "divider", my: 0.5 }} /> : null}
            </Stack>
            <Box pb={i < histories.length - 1 ? 1.5 : 0} minWidth={0}>
              <Typography variant="body2" fontWeight={600}>{labels[h.action] || h.action}</Typography>
              <Typography variant="caption" color="text.secondary" component="div">{formatDateTime(h.created_at)} · {h.actor_name || "—"}</Typography>
              {h.reason ? <Typography variant="caption" color="text.secondary" component="div" sx={{ fontStyle: "italic", wordBreak: "break-word" }}>“{h.reason}”</Typography> : null}
            </Box>
          </Stack>
        );
      })}
    </Box>
  );
}
