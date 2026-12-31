"use client";

import { alpha, useTheme } from "@mui/material/styles";
import { Box, Button, ButtonBase, InputAdornment, Stack, TextField, Typography } from "@mui/material";
import { useState } from "react";
import { ArrowDown, ArrowRight, Bank, Building, Card, Money, ReceiptItem } from "iconsax-react";

import { MONO } from "../transfer-bank-kas/form-parts";
import { formatAmountInput, terbilang } from "../transfer-bank-kas/utils";
import { METHODS, accountingMeta, formatDate, money, parseAmount, periodLabel, sum, unreadable } from "./utils";

const NUM = { fontVariantNumeric: "tabular-nums" };
const cellSx = { py: 1, px: 1.25, borderBottom: "1px solid", borderColor: "divider", fontSize: "0.8125rem", verticalAlign: "middle" };
const headSx = { color: "text.secondary", fontWeight: 500, textAlign: "left", fontSize: "0.75rem", bgcolor: "action.hover", whiteSpace: "nowrap" };
export const tableSx = { width: "100%", borderCollapse: "collapse", "& td, & th": cellSx, "& th": headSx, "& .num": { textAlign: "right", whiteSpace: "nowrap", ...NUM } };

function RadioDot({ selected }) {
  return (
    <Box aria-hidden sx={{ width: 16, height: 16, flexShrink: 0, borderRadius: "50%", border: "1.5px solid", borderColor: selected ? "primary.main" : "divider", display: "grid", placeItems: "center" }}>
      {selected ? <Box sx={{ width: 8, height: 8, borderRadius: "50%", bgcolor: "primary.main" }} /> : null}
    </Box>
  );
}

const optionSx = (theme, selected) => ({
  display: "flex", alignItems: "flex-start", justifyContent: "flex-start", gap: 1.25, textAlign: "left", p: 1.5, borderRadius: 1.5, border: "1px solid", width: "100%",
  borderColor: selected ? "primary.main" : "divider",
  boxShadow: selected ? `inset 0 0 0 1px ${theme.palette.primary.main}` : "none",
  bgcolor: selected ? alpha(theme.palette.primary.main, 0.06) : "background.paper",
  "&:hover": { borderColor: selected ? "primary.main" : "text.disabled" },
  "&.Mui-focusVisible": { outline: `2px solid ${alpha(theme.palette.primary.main, 0.5)}`, outlineOffset: 2 }
});

/** Pilihan cara: Dibayar / Potong sewa. */
export function MethodPicker({ value, onChange }) {
  const theme = useTheme();
  return (
    <Box role="radiogroup" aria-label="Cara pelunasan" sx={{ display: "grid", gap: 1.25, gridTemplateColumns: { xs: "minmax(0, 1fr)", sm: "repeat(2, minmax(0, 1fr))" } }}>
      {METHODS.map((m) => {
        const selected = m.value === value;
        const Icon = m.value === "BAYAR" ? Money : ReceiptItem;
        return (
          <ButtonBase key={m.value} role="radio" aria-checked={selected} onClick={() => onChange(m.value)} data-testid={`pba-method-${m.value}`} sx={optionSx(theme, selected)}>
            <Box sx={{ mt: "2px" }}><RadioDot selected={selected} /></Box>
            <Box flex={1} minWidth={0}>
              <Typography variant="subtitle2" color={selected ? "primary.main" : "text.primary"}>{m.label}</Typography>
              <Typography variant="caption" color="text.secondary" component="div" sx={{ lineHeight: 1.4 }}>{m.hint}</Typography>
            </Box>
            <Box sx={{ color: selected ? "primary.main" : "text.disabled", display: "inline-flex" }}><Icon size={20} variant={selected ? "Bold" : "Linear"} /></Box>
          </ButtonBase>
        );
      })}
    </Box>
  );
}

function LineAmount({ period, value, max, onChange }) {
  const [focused, setFocused] = useState(false);
  const issue = unreadable(value) ? "Nilai tidak terbaca" : parseAmount(value) > Number(max) ? "Melebihi sisa" : null;
  return (
    <TextField fullWidth size="small" value={focused ? value : formatAmountInput(value)} placeholder="0" error={Boolean(issue)} helperText={issue}
      onFocus={(e) => { const el = e.target; setFocused(true); requestAnimationFrame(() => el.select()); }} onBlur={() => setFocused(false)} onChange={(e) => onChange(e.target.value.replace(/[^\d.,]/g, ""))}
      InputProps={{ startAdornment: <InputAdornment position="start">Rp</InputAdornment>, sx: { ...NUM, "& input": { textAlign: "right" } } }}
      inputProps={{ inputMode: "decimal", "data-testid": `pba-line-${period}`, "aria-label": `Nilai pelunasan ${periodLabel(period)}` }} />
  );
}

/** Isian nilai per bulan; bulan tanpa sisa tidak ditampilkan kecuali sudah terisi di draf (mis. Proses HPP-nya dibatalkan). */
export function DebtLines({ periods, lines, onChange }) {
  const gone = Object.keys(lines).filter((period) => !periods.some((p) => p.period === period)).map((period) => ({ period, sisa: 0, pending: 0 }));
  const shown = [...periods, ...gone].filter((p) => p.sisa > 0 || lines[p.period]).sort((a, b) => a.period.localeCompare(b.period));
  if (!shown.length) return <Typography variant="body2" color="text.secondary">Tidak ada sisa utang solar untuk pasangan PT ini.</Typography>;
  return (
    <Stack spacing={1.25} data-testid="pba-lines">
      {shown.map((p) => (
        <Box key={p.period} sx={{ display: "grid", gap: 1.25, alignItems: "center", gridTemplateColumns: { xs: "minmax(0, 1fr) auto", sm: "minmax(0, 1fr) minmax(0, 220px) auto" }, border: "1px solid", borderColor: "divider", borderRadius: 1.5, px: 1.5, py: 1.25 }}>
          <Box minWidth={0}>
            <Typography variant="subtitle2">{periodLabel(p.period)}</Typography>
            <Typography variant="caption" color="text.secondary" component="div" sx={NUM}>
              Sisa utang Rp {money(p.sisa)}{p.pending > 0 ? ` · Rp ${money(p.pending)} menunggu persetujuan` : ""}
            </Typography>
          </Box>
          <Box sx={{ gridColumn: { xs: "1 / -1", sm: "auto" }, gridRow: { xs: 2, sm: "auto" } }}>
            <LineAmount period={p.period} value={lines[p.period] || ""} max={p.sisa} onChange={(v) => onChange(p.period, v)} />
          </Box>
          <Button size="small" onClick={() => onChange(p.period, String(p.sisa))} disabled={p.sisa <= 0} data-testid={`pba-full-${p.period}`}>Lunasi</Button>
        </Box>
      ))}
    </Stack>
  );
}

/** Pilihan invoice sewa; yang belum bisa dipotong tetap tampil beserta alasannya. */
export function RentPicker({ rents, value, onChange, error }) {
  const theme = useTheme();
  if (!rents.length) return <Typography variant="body2" color="text.secondary">Tidak ada invoice sewa yang belum lunas antara kedua PT.</Typography>;
  return (
    <Stack spacing={1.25} role="radiogroup" aria-label="Invoice sewa">
      {rents.map((r) => {
        const selected = Boolean(r.faktur_id) && String(r.faktur_id) === String(value);
        return (
          <ButtonBase key={`${r.faktur_id || ""}-${r.ar_invoice_id || ""}`} role="radio" aria-checked={selected} disabled={!r.ready} onClick={() => onChange(String(r.faktur_id))} data-testid={`pba-rent-${r.faktur_id || r.ar_invoice_id}`}
            sx={{ ...optionSx(theme, selected), bgcolor: r.ready ? optionSx(theme, selected).bgcolor : "action.hover" }}>
            <Box sx={{ mt: "2px" }}><RadioDot selected={selected} /></Box>
            <Box flex={1} minWidth={0}>
              <Typography variant="subtitle2" color={selected ? "primary.main" : "text.primary"} sx={{ wordBreak: "break-word" }}>{r.number}</Typography>
              <Typography variant="caption" color="text.secondary" component="div">{r.date ? formatDate(r.date) : "Tanpa tanggal"}{r.reserved > 0 ? ` · Rp ${money(r.reserved)} menunggu persetujuan` : ""}</Typography>
              {r.reasons.map((reason) => <Typography key={reason} variant="caption" color="warning.dark" component="div">{reason}</Typography>)}
            </Box>
            <Box textAlign="right" flexShrink={0}>
              <Typography variant="caption" color="text.secondary" component="div">Bisa dipotong</Typography>
              <Typography variant="subtitle2" sx={NUM}>{r.ready ? `Rp ${money(r.max)}` : "—"}</Typography>
            </Box>
          </ButtonBase>
        );
      })}
      {error ? <Typography variant="caption" color="error.main">{error}</Typography> : null}
    </Stack>
  );
}

function PartyCard({ role, party, detail, mono, amount, sign, note }) {
  return (
    <Box sx={{ border: "1px solid", borderColor: "divider", borderRadius: 1.5, p: 1.75, minWidth: 0, bgcolor: "background.paper" }}>
      <Stack direction="row" spacing={0.75} alignItems="center" color="text.secondary" mb={0.75}>
        <Building size={15} />
        <Typography variant="caption" fontWeight={600} color="text.secondary">{role}</Typography>
      </Stack>
      <Typography variant="subtitle1" noWrap title={party.name}>{party.name}</Typography>
      <Typography variant="caption" color="text.secondary" component="div" noWrap title={detail || undefined} sx={{ minHeight: 18 }}>
        {detail}{mono ? <Box component="span" sx={{ fontFamily: MONO }}> · {mono}</Box> : null}
      </Typography>
      <Stack direction="row" justifyContent="space-between" alignItems="baseline" mt={1.25} spacing={1}>
        <Typography variant="caption" color="text.secondary" noWrap>{note}</Typography>
        <Typography variant="subtitle2" sx={{ ...NUM, whiteSpace: "nowrap", color: sign > 0 ? "success.main" : "text.primary" }}>{amount ? `${sign < 0 ? "−" : sign > 0 ? "+" : ""}${money(amount)}` : "—"}</Typography>
      </Stack>
    </Box>
  );
}

/** Hero detail: nilai, terbilang, PT yang berutang → PT pemilik solar. */
export function SettlementHero({ doc }) {
  const paid = doc.method === "BAYAR";
  const Icon = paid ? Bank : Card;
  return (
    <Box>
      <Stack direction="row" spacing={0.75} alignItems="center" color="text.secondary">
        <Icon size={14} />
        <Typography variant="caption" color="text.secondary">Nilai pelunasan · {doc.method_label}</Typography>
      </Stack>
      <Typography sx={{ ...NUM, fontSize: { xs: "1.75rem", sm: "2rem" }, fontWeight: 600, lineHeight: 1.25, mt: 0.25 }}>Rp {money(doc.amount)}</Typography>
      <Typography variant="caption" color="text.secondary" component="div">{terbilang(doc.amount)}</Typography>
      <Box sx={{ display: "grid", gap: 1.5, mt: 2.5, alignItems: "center", gridTemplateColumns: { xs: "minmax(0, 1fr)", sm: "minmax(0, 1fr) auto minmax(0, 1fr)" } }}>
        <PartyCard role={`Yang berutang · ${doc.debtor.code}`} party={doc.debtor} detail={paid ? doc.debtor.bank?.name : "Piutang sewanya berkurang"} mono={paid ? doc.debtor.bank?.rekening : null}
          amount={paid ? sum([doc.amount, doc.fee_amount]) : doc.amount} sign={paid ? -1 : 0} note={!paid ? "nilai potongan" : doc.fee_amount > 0 ? `termasuk biaya Rp ${money(doc.fee_amount)}` : "dana keluar"} />
        <Stack alignItems="center" color="text.disabled">
          <Box sx={{ display: { xs: "none", sm: "inline-flex" } }}><ArrowRight size={18} /></Box>
          <Box sx={{ display: { xs: "inline-flex", sm: "none" } }}><ArrowDown size={18} /></Box>
        </Stack>
        <PartyCard role={`Pemilik solar · ${doc.creditor.code}`} party={doc.creditor} detail={paid ? doc.creditor.bank?.name : "Utang sewanya berkurang"} mono={paid ? doc.creditor.bank?.rekening : null}
          amount={doc.amount} sign={paid ? 1 : 0} note={paid ? "dana masuk" : "nilai potongan"} />
      </Box>
    </Box>
  );
}

/** Rincian per bulan. `sisa` dari be = utang bulan itu tanpa menghitung dokumen ini. */
export function SettledLines({ lines, showAfter }) {
  return (
    <Box sx={{ border: "1px solid", borderColor: "divider", borderRadius: 1.5, overflowX: "auto" }}>
      <Box component="table" data-testid="pba-detail-lines" sx={{ ...tableSx, minWidth: showAfter ? 480 : 260, "& tbody tr:last-of-type td": { borderBottom: 0 } }}>
        <thead>
          <tr><th>Bulan BBM</th>{showAfter ? <th className="num">Sisa sebelumnya</th> : null}<th className="num">Dilunasi</th>{showAfter ? <th className="num">Sisa sesudahnya</th> : null}</tr>
        </thead>
        <tbody>
          {lines.map((l) => {
            const after = sum([l.sisa, -l.amount]);
            return (
              <tr key={l.period}>
                <td>{periodLabel(l.period)}</td>
                {showAfter ? <td className="num">{money(l.sisa)}</td> : null}
                <Box component="td" className="num" sx={{ fontWeight: 600 }}>{money(l.amount)}</Box>
                {showAfter ? <Box component="td" className="num" sx={{ color: after < 0 ? "error.main" : undefined }}>{money(after)}</Box> : null}
              </tr>
            );
          })}
        </tbody>
      </Box>
    </Box>
  );
}

/** Status kiriman jurnal; setelah dibatalkan juga nomor jurnal dan pembaliknya di tiap PT. */
export function JournalStatus({ accounting, status }) {
  const meta = accountingMeta(accounting, status);
  if (!meta) return null;
  const journals = status === "DIBATALKAN" ? (accounting.journals || []).filter((j) => j.journal_no || j.reversal_no) : [];
  return (
    <Stack spacing={1.5} data-testid="pba-accounting">
      <Stack direction="row" spacing={1.25} alignItems="flex-start">
        <Box sx={{ width: 8, height: 8, borderRadius: "50%", bgcolor: meta.tone === "default" ? "text.disabled" : `${meta.tone}.main`, mt: "6px", flexShrink: 0 }} />
        <Box minWidth={0}>
          <Typography variant="body2" fontWeight={600}>{meta.title}</Typography>
          {meta.issue && accounting.pesan ? <Typography variant="caption" color="error.main" component="div" sx={{ wordBreak: "break-word" }}>{accounting.pesan}</Typography> : null}
        </Box>
      </Stack>
      {journals.map((j) => (
        <Stack key={j.company} direction="row" justifyContent="space-between" alignItems="baseline" spacing={1} sx={{ borderTop: "1px solid", borderColor: "divider", pt: 1 }}>
          <Typography variant="caption" color="text.secondary">Pembukuan {j.company}</Typography>
          <Box textAlign="right">
            <Typography variant="caption" component="div" sx={{ fontFamily: MONO }}>{j.journal_no || "—"}</Typography>
            {j.reversal_no ? <Typography variant="caption" component="div" color="text.secondary">dibalik <Box component="span" sx={{ fontFamily: MONO }}>{j.reversal_no}</Box></Typography> : null}
          </Box>
        </Stack>
      ))}
    </Stack>
  );
}
