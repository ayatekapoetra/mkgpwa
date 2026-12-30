"use client";

import { useState } from "react";
import { alpha, useTheme } from "@mui/material/styles";
import { Autocomplete, Box, Divider, IconButton, MenuItem, Stack, TextField, Tooltip, Typography } from "@mui/material";
import { ArrowDown, ArrowRight, EmptyWallet, Shop, Trash } from "iconsax-react";

import { KeyValue, MappingTag, MONO } from "views/cashier/transfer-bank-kas/form-parts";
import { formatAmountInput, terbilang } from "views/cashier/transfer-bank-kas/utils";
import { balanceStatus, formatDate, lineSubtotal, money, saldoAvailable } from "./utils";

const NUM = { fontVariantNumeric: "tabular-nums" };
const signedRp = (v) => (v < 0 ? `−Rp ${money(-v)}` : `Rp ${money(v)}`);
const qtyText = (v) => new Intl.NumberFormat("id-ID", { maximumFractionDigits: 3 }).format(Number(v) || 0);
export const coaLabel = (c) => (c ? `${c.alias || c.kode} — ${c.nama}` : "");

function KasOptionRow({ kas }) {
  const available = saldoAvailable(kas.saldo);
  return (
    <Stack direction="row" spacing={1.5} alignItems="center" width="100%">
      <Box minWidth={0} flex={1}>
        <Typography variant="body2" noWrap>{kas.name}</Typography>
        <Typography variant="caption" color={kas.submittable ? "text.secondary" : "warning.main"} noWrap component="div">
          {kas.submittable ? `Akun ${kas.keu_mapping?.keu_coa_code || "—"}` : "Belum dipetakan di mkgkeu"}
        </Typography>
      </Box>
      <Typography variant="caption" color="text.secondary" sx={{ ...NUM, flexShrink: 0 }}>{available === null ? "saldo —" : `Rp ${money(available)}`}</Typography>
    </Stack>
  );
}

/** Pilih kas kecil + akun mkgkeu dan saldo tersedia (saldo mkgkeu dikurangi pengajuan lain yang belum diterima). */
export function KasSlot({ rows, value, onChange, disabled, error }) {
  const theme = useTheme();
  const available = saldoAvailable(value?.saldo);
  const inFlight = Number(value?.saldo?.in_flight || 0);
  return (
    <Box sx={{ display: "grid", gap: 2, gridTemplateColumns: { xs: "minmax(0, 1fr)", md: "minmax(0, 1fr) minmax(0, 1fr)" }, alignItems: "start" }}>
      <Autocomplete
        size="small"
        options={rows}
        value={value}
        disabled={disabled}
        onChange={(_, k) => onChange(k ? String(k.id) : "")}
        getOptionLabel={(k) => k?.name || ""}
        isOptionEqualToValue={(a, b) => String(a.id) === String(b.id)}
        noOptionsText="Tidak ada kas kecil aktif di bisnis unit ini"
        renderOption={(props, k) => (
          <li {...props} key={k.id}>
            <KasOptionRow kas={k} />
          </li>
        )}
        renderInput={(p) => (
          <TextField {...p} label="Kas kecil *" InputLabelProps={{ ...p.InputLabelProps, shrink: true }} placeholder={disabled ? "Pilih bisnis unit dulu" : "Cari kas kecil"}
            error={Boolean(error)} helperText={error || "Kas yang membayar; saldonya berkurang saat diajukan."} inputProps={{ ...p.inputProps, "data-testid": "pcx-kas" }} />
        )}
      />
      {value ? (
        <Stack spacing={0.5} sx={{ border: "1px solid", borderColor: "divider", borderRadius: 1.5, px: 1.5, py: 1.25 }}>
          <KeyValue label="Akun mkgkeu"><MappingTag wallet={value} /></KeyValue>
          {value.saldo ? (
            <>
              <KeyValue label="Saldo di mkgkeu">Rp {money(value.saldo.projected)}</KeyValue>
              {inFlight > 0 ? <KeyValue label="Pengajuan lain belum diterima">−{money(inFlight)}</KeyValue> : null}
              <Divider sx={{ borderStyle: "dashed", my: "4px !important" }} />
              <KeyValue label="Saldo tersedia" emphasis>Rp {money(available)}</KeyValue>
            </>
          ) : (
            <KeyValue label="Saldo">
              <Box component="span" sx={{ color: "warning.dark" }}>{value.submittable ? "Tidak terbaca dari mkgkeu" : "Tersedia setelah dipetakan"}</Box>
            </KeyValue>
          )}
        </Stack>
      ) : (
        <Typography variant="caption" color="text.disabled" component="div" sx={{ bgcolor: alpha(theme.palette.text.primary, 0.03), borderRadius: 1, px: 1.25, py: 1 }}>
          Akun mkgkeu dan saldo tersedia tampil setelah kas kecil dipilih.
        </Typography>
      )}
    </Box>
  );
}

/** Saldo tersedia − pengeluaran ini = sisa, dengan batang pemakaian. */
export function SaldoMeter({ kas, total }) {
  if (!kas) return <Typography variant="caption" color="text.disabled" component="div">Pilih kas kecil untuk melihat saldo.</Typography>;
  const check = balanceStatus(kas, total);
  if (check.available === null) {
    return (
      <Typography variant="caption" color="warning.dark" component="div">
        {kas.submittable === false ? "Kas belum dipetakan di mkgkeu, saldo belum tersedia." : "Saldo dari mkgkeu tidak terbaca saat ini; Ajukan tetap bisa tanpa pemeriksaan saldo."}
      </Typography>
    );
  }
  const rest = Math.round((check.available - total) * 100) / 100;
  const pct = check.available > 0 ? Math.min(100, (total / check.available) * 100) : total > 0 ? 100 : 0;
  const over = check.insufficient;
  return (
    <Stack spacing={0.75}>
      <Row label="Saldo tersedia" value={`Rp ${money(check.available)}`} />
      <Row label="Pengeluaran ini" value={total > 0 ? `−${money(total)}` : "—"} />
      <Divider sx={{ my: "4px !important" }} />
      <Row label="Sisa setelah diajukan" value={signedRp(rest)} strong color={over ? "error.main" : undefined} />
      <Box sx={{ height: 6, borderRadius: 3, bgcolor: "action.hover", overflow: "hidden", mt: "8px !important" }} aria-hidden>
        <Box sx={{ height: "100%", width: `${pct}%`, bgcolor: over ? "error.main" : "primary.main", borderRadius: 3, transition: "width 160ms" }} />
      </Box>
      <Typography variant="caption" color={over ? "error.main" : "text.secondary"} component="div">
        {over ? `Melebihi saldo Rp ${money(check.shortfall)}` : total > 0 ? `Memakai ${pct < 1 ? "<1" : Math.round(pct)}% saldo tersedia` : "Belum ada pengeluaran"}
      </Typography>
    </Stack>
  );
}

function Row({ label, value, strong, color }) {
  return (
    <Stack direction="row" justifyContent="space-between" alignItems="baseline" spacing={1}>
      <Typography variant="caption" color={strong ? "text.primary" : "text.secondary"} fontWeight={strong ? 600 : 400}>{label}</Typography>
      <Typography variant={strong ? "subtitle2" : "caption"} sx={{ ...NUM, whiteSpace: "nowrap" }} color={color || "text.primary"}>{value}</Typography>
    </Stack>
  );
}

/** Input harga: angka dikelompokkan saat tidak difokus. Nilai yang disimpan tetap ketikan pengguna. */
function MoneyField({ value, onChange, error, testId, disabled }) {
  const [focused, setFocused] = useState(false);
  return (
    <TextField
      fullWidth
      size="small"
      label="Harga (Rp) *"
      value={focused ? value : formatAmountInput(value)}
      disabled={disabled}
      onFocus={() => setFocused(true)}
      onBlur={() => setFocused(false)}
      onChange={(e) => onChange(e.target.value.replace(/[^\d.,]/g, ""))}
      error={Boolean(error)}
      helperText={error ? "Harga > 0" : undefined}
      placeholder="0"
      InputProps={{ sx: NUM }}
      inputProps={{ inputMode: "decimal", "data-testid": testId }}
    />
  );
}

/** Satu baris rincian biaya: akun & keterangan, lalu qty × harga = subtotal. */
export function ExpenseLine({ index, line, coaOptions, satuanOptions, disabled, canRemove, onChange, onRemove, err }) {
  const coa = coaOptions.find((c) => String(c.id) === String(line.coa_id)) || null;
  const subtotal = lineSubtotal(line);
  const hasError = ["coa_id", "qty", "satuan", "harga"].some((f) => err(f));
  return (
    <Box data-testid={`pcx-line-${index}`} sx={{ border: "1px solid", borderColor: hasError ? "error.main" : "divider", borderRadius: 1.5, p: { xs: 1.5, sm: 1.75 }, bgcolor: "background.paper" }}>
      <Stack direction="row" spacing={1.25} alignItems="flex-start">
        <Box aria-hidden sx={{ width: 22, height: 22, mt: "9px", flexShrink: 0, borderRadius: 1, bgcolor: "action.hover", display: "grid", placeItems: "center" }}>
          <Typography variant="caption" fontWeight={600} color="text.secondary" sx={{ ...NUM, lineHeight: 1 }}>{index + 1}</Typography>
        </Box>
        <Box flex={1} minWidth={0}>
          <Box sx={{ display: "grid", gap: 1.25, gridTemplateColumns: { xs: "minmax(0, 1fr)", md: "minmax(0, 7fr) minmax(0, 5fr)" } }}>
            <Autocomplete
              size="small"
              options={coaOptions}
              value={coa}
              disabled={disabled}
              getOptionLabel={coaLabel}
              isOptionEqualToValue={(a, b) => String(a.id) === String(b.id)}
              onChange={(_, c) => onChange({ coa_id: c ? String(c.id) : "" })}
              noOptionsText="Tidak ada akun beban (tipe 5) yang punya kode akun KEU"
              renderOption={(props, c) => (
                <li {...props} key={c.id}>
                  <Stack direction="row" spacing={1.25} alignItems="baseline" minWidth={0}>
                    <Box component="span" sx={{ fontFamily: MONO, fontSize: "0.8125rem", color: "text.secondary", flexShrink: 0 }}>{c.alias || c.kode}</Box>
                    <Typography variant="body2" noWrap>{c.nama}</Typography>
                  </Stack>
                </li>
              )}
              renderInput={(p) => <TextField {...p} label="Akun beban *" placeholder={disabled ? "Pilih bisnis unit dulu" : "Cari kode atau nama akun"} InputLabelProps={{ ...p.InputLabelProps, shrink: true }} error={Boolean(err("coa_id"))} helperText={err("coa_id") || undefined} />}
            />
            <TextField fullWidth size="small" label="Keterangan" placeholder="mis. Kertas A4, bensin genset" InputLabelProps={{ shrink: true }} value={line.uraian} onChange={(e) => onChange({ uraian: e.target.value })} inputProps={{ maxLength: 255 }} />
          </Box>
          <Box sx={{ display: "grid", gap: 1.25, mt: 1.25, alignItems: "start", gridTemplateColumns: { xs: "repeat(2, minmax(0, 1fr))", md: "68px 116px minmax(0, 1fr) minmax(0, 1fr)" } }}>
            <TextField fullWidth size="small" label="Qty *" value={line.qty} onChange={(e) => onChange({ qty: e.target.value })}
              error={Boolean(err("qty"))} helperText={err("qty") ? "Qty > 0" : undefined} InputProps={{ sx: NUM }} inputProps={{ inputMode: "decimal", "data-testid": `pcx-qty-${index}` }} />
            <TextField select fullWidth size="small" label="Satuan *" value={satuanOptions.some((o) => o.nilai === line.satuan) ? line.satuan : ""}
              onChange={(e) => onChange({ satuan: e.target.value })} disabled={!satuanOptions.length}
              error={Boolean(err("satuan"))} helperText={err("satuan") ? "Pilih satuan" : undefined} inputProps={{ "data-testid": `pcx-satuan-${index}` }}>
              {satuanOptions.map((o) => <MenuItem key={o.nilai} value={o.nilai}>{o.teks}</MenuItem>)}
            </TextField>
            <MoneyField value={line.harga} onChange={(v) => onChange({ harga: v })} error={err("harga")} testId={`pcx-harga-${index}`} />
            <Stack justifyContent="center" alignItems="flex-end" sx={{ height: 40, px: 1.25, borderRadius: 1, bgcolor: "action.hover" }}>
              <Typography variant="caption" color="text.secondary" lineHeight={1.2} sx={{ fontSize: "0.6875rem" }}>Subtotal</Typography>
              <Typography variant="subtitle2" lineHeight={1.3} data-testid={`pcx-subtotal-${index}`} sx={{ ...NUM, color: subtotal > 0 ? "text.primary" : "text.disabled", whiteSpace: "nowrap" }}>
                {money(subtotal)}
              </Typography>
            </Stack>
          </Box>
        </Box>
        <Tooltip title={canRemove ? "Hapus baris" : "Minimal satu baris"}>
          <span>
            <IconButton size="small" disabled={!canRemove} onClick={onRemove} aria-label={`Hapus baris ${index + 1}`} sx={{ mt: "5px", color: "text.secondary", "&:hover": { color: "error.main" } }}>
              <Trash size={18} />
            </IconButton>
          </span>
        </Tooltip>
      </Stack>
    </Box>
  );
}

/** Tabel rincian biaya di detail (daftar bertumpuk di layar kecil). */
export function ExpenseTable({ lines, total }) {
  const cell = { py: 1.1, px: 1.25, borderBottom: "1px solid", borderColor: "divider", fontSize: "0.8125rem", verticalAlign: "top" };
  const unit = (l) => l.satuan_label || l.satuan || "";
  const price = (l) => money(Number(l.harga) > 0 ? l.harga : l.amount);
  return (
    <Box sx={{ border: "1px solid", borderColor: "divider", borderRadius: 1.5, overflow: "hidden" }}>
      <Box component="ul" sx={{ display: { xs: "block", sm: "none" }, listStyle: "none", m: 0, p: 0 }}>
        {lines.map((l) => (
          <Box component="li" key={l.line_no} sx={{ px: 1.5, py: 1.25, borderBottom: "1px solid", borderColor: "divider" }}>
            <Stack direction="row" justifyContent="space-between" spacing={1} alignItems="baseline">
              <Typography variant="body2" fontWeight={500} sx={{ minWidth: 0 }}>
                <Box component="span" sx={{ fontFamily: MONO, color: "text.secondary", mr: 0.75 }}>{l.coa_alias || l.coa_kode}</Box>{l.coa_name}
              </Typography>
              <Typography variant="body2" fontWeight={600} sx={{ ...NUM, whiteSpace: "nowrap" }}>{money(l.amount)}</Typography>
            </Stack>
            <Typography variant="caption" color="text.secondary" component="div" sx={{ mt: 0.25 }}>
              {[l.uraian, `${qtyText(l.qty)} ${unit(l)} × ${price(l)}`.replace(/\s+×/, " ×")].filter(Boolean).join(" · ")}
            </Typography>
          </Box>
        ))}
      </Box>
      <Box sx={{ overflowX: "auto", display: { xs: "none", sm: "block" } }}>
        <Box component="table" data-testid="pcx-lines" sx={{ width: "100%", minWidth: 560, borderCollapse: "collapse", "& td, & th": cell, "& th": { color: "text.secondary", fontWeight: 500, textAlign: "left", fontSize: "0.75rem", bgcolor: "action.hover" } }}>
          <thead>
            <tr>
              <th style={{ width: 36 }}>#</th>
              <th>Akun beban</th>
              <th>Keterangan</th>
              <th style={{ textAlign: "right", width: 170 }}>Qty × Harga</th>
              <th style={{ textAlign: "right", width: 120 }}>Subtotal (Rp)</th>
            </tr>
          </thead>
          <tbody>
            {lines.map((l) => (
              <tr key={l.line_no}>
                <Box component="td" sx={{ ...NUM, color: "text.secondary" }}>{l.line_no}</Box>
                <td>
                  <Box sx={{ fontFamily: MONO, fontSize: "0.75rem", color: "text.secondary", lineHeight: 1.5 }}>{l.coa_alias || l.coa_kode}</Box>
                  <Box>{l.coa_name}</Box>
                </td>
                <Box component="td" sx={{ color: l.uraian ? "text.primary" : "text.disabled" }}>{l.uraian || "—"}</Box>
                <Box component="td" sx={{ ...NUM, textAlign: "right", whiteSpace: "nowrap", color: "text.secondary" }}>
                  {qtyText(l.qty)} {unit(l)} × {price(l)}
                </Box>
                <Box component="td" sx={{ ...NUM, textAlign: "right", fontWeight: 600, whiteSpace: "nowrap" }}>{money(l.amount)}</Box>
              </tr>
            ))}
          </tbody>
        </Box>
      </Box>
      <Stack direction="row" justifyContent="space-between" alignItems="baseline" sx={{ px: 1.5, py: 1.25, bgcolor: "action.hover" }}>
        <Typography variant="caption" color="text.secondary">Total · {lines.length} baris</Typography>
        <Typography variant="subtitle1" sx={NUM} data-testid="pcx-detail-total">Rp {money(total)}</Typography>
      </Stack>
    </Box>
  );
}

function PartyCard({ icon, eyebrow, title, sub, note, amount, footer }) {
  return (
    <Box sx={{ border: "1px solid", borderColor: "divider", borderRadius: 1.5, p: 1.75, minWidth: 0, bgcolor: "background.paper" }}>
      <Stack direction="row" spacing={0.75} alignItems="center" color="text.secondary" mb={0.75}>
        {icon}
        <Typography variant="caption" fontWeight={600} color="text.secondary">{eyebrow}</Typography>
      </Stack>
      <Typography variant="subtitle1" noWrap title={title} color={title ? "text.primary" : "text.disabled"}>{title || "Tidak dicatat"}</Typography>
      <Typography variant="caption" color="text.secondary" component="div" noWrap sx={{ minHeight: 18 }}>{sub}</Typography>
      <Stack direction="row" justifyContent="space-between" alignItems="baseline" mt={1.25} spacing={1}>
        <Typography variant="caption" color="text.secondary" noWrap>{note}</Typography>
        {amount ? <Typography variant="subtitle2" sx={{ ...NUM, whiteSpace: "nowrap" }}>{amount}</Typography> : null}
      </Stack>
      {footer ? <Typography variant="caption" color="text.secondary" component="div" sx={NUM}>{footer}</Typography> : null}
    </Box>
  );
}

/** Hero detail: total, terbilang, kas kecil → penerima. */
export function DetailHero({ doc }) {
  const accounts = new Set((doc.lines || []).map((l) => l.coa_id)).size;
  const available = doc.status === "DRAFT" ? saldoAvailable(doc.saldo) : null;
  const kasFooter = !doc.saldo
    ? "Saldo mkgkeu tidak terbaca"
    : doc.status === "DRAFT"
      ? `Saldo tersedia kini Rp ${money(available)}`
      : `Saldo kas kini Rp ${money(doc.saldo.projected)}`;
  return (
    <Box>
      <Typography variant="caption" color="text.secondary" component="div">Total pengeluaran</Typography>
      <Typography sx={{ ...NUM, fontSize: { xs: "1.75rem", sm: "2rem" }, fontWeight: 600, lineHeight: 1.25, mt: 0.25 }}>Rp {money(doc.total)}</Typography>
      <Typography variant="caption" color="text.secondary" component="div">{terbilang(doc.total)}</Typography>
      <Box sx={{ display: "grid", gap: 1.5, mt: 2.5, alignItems: "stretch", gridTemplateColumns: { xs: "minmax(0, 1fr)", sm: "minmax(0, 1fr) auto minmax(0, 1fr)" } }}>
        <PartyCard icon={<EmptyWallet size={15} />} eyebrow="Dari · Kas kecil" title={doc.kas?.name} sub={doc.cabang?.nama ? `Cabang ${doc.cabang.nama}` : "Tanpa cabang"}
          note={doc.status === "DIBATALKAN" && doc.submitted_at ? "dikembalikan saat dibatalkan" : "dana keluar"} amount={`−${money(doc.total)}`} footer={kasFooter} />
        <Stack alignItems="center" justifyContent="center" color="text.disabled">
          <Box sx={{ display: { xs: "none", sm: "inline-flex" } }}><ArrowRight size={18} /></Box>
          <Box sx={{ display: { xs: "inline-flex", sm: "none" } }}><ArrowDown size={18} /></Box>
        </Stack>
        <PartyCard icon={<Shop size={15} />} eyebrow="Ke · Penerima / toko" title={doc.penerima} sub={`${(doc.lines || []).length} baris biaya · ${accounts} akun beban`}
          note="Tanggal pengeluaran" amount={formatDate(doc.trx_date)} />
      </Box>
    </Box>
  );
}
