"use client";

import { useState } from "react";
import { alpha, useTheme } from "@mui/material/styles";
import { Autocomplete, Box, ButtonBase, Divider, IconButton, InputAdornment, Stack, TextField, Tooltip, Typography } from "@mui/material";
import { ArrowDown, ArrowRight, ArrowSwapHorizontal, Bank, CloseCircle, EmptyWallet, InfoCircle, TickCircle, Warning2 } from "iconsax-react";

import { formatAmountInput, money, parseAmount, terbilang, walletRoles } from "./utils";

export const MONO = 'ui-monospace, SFMono-Regular, "SF Mono", Menlo, Consolas, monospace';
const NUM = { fontVariantNumeric: "tabular-nums" };

export const WalletIcon = ({ type, size = 18, ...rest }) => (type === "BANK" ? <Bank size={size} {...rest} /> : <EmptyWallet size={size} {...rest} />);

/** Bagian form bernomor: nomor langkah, judul, keterangan singkat. */
export function Section({ step, title, description, action, children }) {
  return (
    <Box component="section" sx={{ px: { xs: 2, sm: 3 }, py: 2.75 }}>
      <Stack direction="row" spacing={1.5} alignItems="flex-start" mb={2}>
        <Box
          aria-hidden
          sx={{ width: 24, height: 24, flexShrink: 0, borderRadius: "50%", border: "1px solid", borderColor: "divider", display: "grid", placeItems: "center", mt: "1px", ...NUM }}
        >
          <Typography variant="caption" fontWeight={600} color="text.secondary" lineHeight={1}>{step}</Typography>
        </Box>
        <Box flex={1} minWidth={0}>
          <Typography variant="subtitle1" lineHeight={1.4}>{title}</Typography>
          {description ? <Typography variant="caption" color="text.secondary">{description}</Typography> : null}
        </Box>
        {action}
      </Stack>
      <Box sx={{ pl: { sm: 4.5 } }}>{children}</Box>
    </Box>
  );
}

/** Pilihan arah: kartu radio dengan ikon jenis dompet sumber → tujuan. */
export function DirectionPicker({ directions, value, isInactive, onChange }) {
  const theme = useTheme();
  return (
    <Box role="radiogroup" aria-label="Arah transfer" sx={{ display: "grid", gap: 1.25, gridTemplateColumns: { xs: "repeat(2, minmax(0, 1fr))", md: "repeat(4, minmax(0, 1fr))" } }}>
      {directions.map((d) => {
        const selected = d.value === value;
        const inactive = isInactive(d.value);
        const roles = walletRoles(d.value);
        const tone = selected ? "primary.main" : "text.secondary";
        return (
          <ButtonBase
            key={d.value}
            role="radio"
            aria-checked={selected}
            disabled={inactive}
            data-testid={`trf-dir-${d.value}`}
            onClick={() => onChange(d.value)}
            sx={{
              display: "block",
              textAlign: "left",
              p: 1.5,
              borderRadius: 1.5,
              border: "1px solid",
              borderColor: selected ? "primary.main" : "divider",
              boxShadow: selected ? `inset 0 0 0 1px ${theme.palette.primary.main}` : "none",
              bgcolor: selected ? alpha(theme.palette.primary.main, 0.06) : "background.paper",
              opacity: inactive ? 0.55 : 1,
              transition: theme.transitions.create(["border-color", "background-color"], { duration: 120 }),
              "&:hover": { borderColor: selected ? "primary.main" : "text.disabled" },
              "&.Mui-focusVisible": { outline: `2px solid ${alpha(theme.palette.primary.main, 0.5)}`, outlineOffset: 2 }
            }}
          >
            <Stack direction="row" alignItems="center" spacing={0.75} sx={{ color: tone, mb: 1 }}>
              <WalletIcon type={roles.source} size={18} variant={selected ? "Bold" : "Linear"} />
              <ArrowRight size={14} />
              <WalletIcon type={roles.target} size={18} variant={selected ? "Bold" : "Linear"} />
              <Box flex={1} />
              <Box
                aria-hidden
                sx={{
                  width: 16, height: 16, borderRadius: "50%", border: "1.5px solid",
                  borderColor: selected ? "primary.main" : "divider",
                  display: "grid", placeItems: "center"
                }}
              >
                {selected ? <Box sx={{ width: 8, height: 8, borderRadius: "50%", bgcolor: "primary.main" }} /> : null}
              </Box>
            </Stack>
            <Typography variant="subtitle2" color={selected ? "primary.main" : "text.primary"}>{d.label}</Typography>
            <Typography variant="caption" color="text.secondary" component="div" sx={{ lineHeight: 1.35, mt: 0.25 }}>
              {inactive ? "Belum aktif" : d.hint}
            </Typography>
          </ButtonBase>
        );
      })}
    </Box>
  );
}

export function KeyValue({ label, children, emphasis }) {
  return (
    <Stack direction="row" justifyContent="space-between" alignItems="baseline" spacing={1}>
      <Typography variant="caption" color="text.secondary" flexShrink={0}>{label}</Typography>
      <Typography variant="caption" component="div" fontWeight={emphasis ? 600 : 500} textAlign="right" sx={{ ...NUM, minWidth: 0, whiteSpace: "nowrap" }}>{children}</Typography>
    </Stack>
  );
}

export function MappingTag({ wallet }) {
  const code = String(wallet?.keu_mapping?.keu_coa_code || "").trim();
  const ok = wallet?.submittable;
  return (
    <Stack direction="row" spacing={0.75} alignItems="center" justifyContent="flex-end">
      {code ? <Box component="span" sx={{ fontFamily: MONO, fontSize: "0.75rem" }}>{code}</Box> : null}
      <Box component="span" sx={{ width: 6, height: 6, borderRadius: "50%", bgcolor: ok ? "success.main" : "warning.main" }} />
      <Box component="span" sx={{ color: ok ? "text.secondary" : "warning.dark" }}>{ok ? "Terpetakan" : "Belum dipetakan"}</Box>
    </Stack>
  );
}

function WalletOptionRow({ wallet, taken }) {
  return (
    <Stack direction="row" spacing={1.5} alignItems="center" width="100%">
      <Box minWidth={0} flex={1}>
        <Typography variant="body2" noWrap>{wallet.name}</Typography>
        <Typography variant="caption" color={wallet.submittable ? "text.secondary" : "warning.main"} noWrap component="div">
          {wallet.rekening ? <Box component="span" sx={{ fontFamily: MONO }}>{wallet.rekening} · </Box> : null}
          {taken ? "Sudah dipilih di sisi lain" : wallet.submittable ? `Akun ${wallet.keu_mapping?.keu_coa_code || "—"}` : "Belum dipetakan di mkgkeu"}
        </Typography>
      </Box>
      <Typography variant="caption" color="text.secondary" sx={{ ...NUM, flexShrink: 0 }}>Rp {money(wallet.saldo)}</Typography>
    </Stack>
  );
}

/**
 * Slot dompet (sumber/tujuan): pencarian dompet + akun KEU, saldo kasir sekarang dan sesudah transfer.
 * `delta` negatif untuk sumber, positif untuk tujuan; `deferred` = tujuan bertambah saat Konfirmasi Diterima.
 */
export function WalletSlot({ side, type, label, rows, value, takenId, onChange, disabled, error, delta = 0, deferred, testId }) {
  const theme = useTheme();
  const after = value ? Number(value.saldo || 0) + delta : null;
  return (
    <Box sx={{ border: "1px solid", borderColor: error ? "error.main" : "divider", borderRadius: 1.5, p: 1.75, height: "100%", bgcolor: "background.paper" }}>
      <Stack direction="row" spacing={1} alignItems="center" mb={1.25} color="text.secondary">
        <WalletIcon type={type} size={16} />
        <Typography variant="caption" fontWeight={600} color="text.secondary">{side === "source" ? "Dari" : "Ke"} · {label}</Typography>
      </Stack>
      <Autocomplete
        size="small"
        options={rows}
        value={value}
        disabled={disabled}
        onChange={(_, w) => onChange(w ? String(w.id) : "")}
        getOptionLabel={(w) => w?.name || ""}
        getOptionDisabled={(w) => String(w.id) === String(takenId)}
        isOptionEqualToValue={(a, b) => String(a.id) === String(b.id)}
        noOptionsText={`Tidak ada ${type === "BANK" ? "rekening bank" : "kas"} di bisnis unit ini`}
        renderOption={(props, w) => (
          <li {...props} key={w.id}>
            <WalletOptionRow wallet={w} taken={String(w.id) === String(takenId)} />
          </li>
        )}
        renderInput={(p) => (
          <TextField {...p} placeholder={disabled ? "Pilih bisnis unit dulu" : `Cari ${type === "BANK" ? "rekening bank" : "kas"}`} error={Boolean(error)} helperText={error}
            inputProps={{ ...p.inputProps, "data-testid": testId }} />
        )}
      />
      {value ? (
        <Stack spacing={0.5} mt={1.5}>
          {value.rekening ? <KeyValue label="No. rekening"><Box component="span" sx={{ fontFamily: MONO }}>{value.rekening}</Box></KeyValue> : null}
          <KeyValue label="Akun mkgkeu"><MappingTag wallet={value} /></KeyValue>
          <KeyValue label="Saldo kasir">Rp {money(value.saldo)}</KeyValue>
          {delta ? (
            <KeyValue label={delta < 0 ? "Keluar" : deferred ? "Masuk (saat diterima)" : "Masuk"}>
              <Box component="span" sx={{ color: delta < 0 ? "text.primary" : "success.main" }}>{delta < 0 ? "−" : "+"}{money(Math.abs(delta))}</Box>
            </KeyValue>
          ) : null}
          <Divider sx={{ borderStyle: "dashed", my: "4px !important" }} />
          <KeyValue label={deferred ? "Setelah diterima" : "Setelah transfer"} emphasis>
            <Box component="span" sx={{ color: after < 0 ? "error.main" : "text.primary" }}>Rp {money(after)}</Box>
          </KeyValue>
        </Stack>
      ) : (
        <Typography variant="caption" color="text.disabled" component="div" mt={1.5} sx={{ bgcolor: alpha(theme.palette.text.primary, 0.03), borderRadius: 1, px: 1.25, py: 1 }}>
          Akun mkgkeu dan saldo kasir tampil setelah {type === "BANK" ? "rekening" : "kas"} dipilih.
        </Typography>
      )}
    </Box>
  );
}

/** Tombol penghubung sumber → tujuan, sekaligus tukar sisi. */
export function FlowConnector({ onSwap, disabled }) {
  return (
    <Stack alignItems="center" justifyContent="center" sx={{ py: { xs: 0.5, sm: 0 } }}>
      <Tooltip title="Tukar sumber dan tujuan">
        <span>
          <IconButton size="small" onClick={onSwap} disabled={disabled} aria-label="Tukar sumber dan tujuan" data-testid="trf-swap"
            sx={{ border: "1px solid", borderColor: "divider", bgcolor: "background.paper", color: "text.secondary", width: 34, height: 34, "&:hover": { color: "primary.main", borderColor: "primary.main", bgcolor: "background.paper" } }}>
            <Box sx={{ display: { xs: "none", sm: "inline-flex" } }}><ArrowSwapHorizontal size={16} /></Box>
            <Box sx={{ display: { xs: "inline-flex", sm: "none" } }}><ArrowDown size={16} /></Box>
          </IconButton>
        </span>
      </Tooltip>
    </Stack>
  );
}

/** Input nominal Rupiah: angka besar, dikelompokkan saat tidak difokus, terbilang di bawahnya. */
export function AmountInput({ value, onChange, error, size = "large", label, helper, disabled, testId, showTerbilang }) {
  const [focused, setFocused] = useState(false);
  const big = size === "large";
  const shown = focused ? value : formatAmountInput(value);
  const words = showTerbilang ? terbilang(parseAmount(value)) : "";
  return (
    <Box>
      {label ? <Typography variant="caption" fontWeight={600} color="text.secondary" component="label" display="block" mb={0.75}>{label}</Typography> : null}
      <TextField
        fullWidth
        size={big ? "medium" : "small"}
        value={shown}
        disabled={disabled}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        onChange={(e) => onChange(e.target.value.replace(/[^\d.,]/g, ""))}
        error={Boolean(error)}
        helperText={error || helper}
        placeholder="0"
        InputProps={{
          startAdornment: <InputAdornment position="start"><Typography color="text.secondary" fontWeight={500} fontSize={big ? "1.05rem" : undefined}>Rp</Typography></InputAdornment>,
          sx: big ? { fontSize: "1.5rem", fontWeight: 600, ...NUM, "& input": { py: 1.25 } } : NUM
        }}
        inputProps={{ inputMode: "decimal", "data-testid": testId, "aria-label": label || "Nominal" }}
      />
      {showTerbilang ? (
        <Typography variant="caption" color="text.secondary" component="div" mt={0.75} minHeight={18} sx={{ fontStyle: words ? "normal" : "italic" }}>
          {words || "Terbilang muncul saat nominal diisi"}
        </Typography>
      ) : null}
    </Box>
  );
}

/** Pilihan waktu penerimaan dana: langsung vs dana dalam perjalanan. */
export function SettlementPicker({ inTransit, onChange }) {
  const theme = useTheme();
  const opts = [
    { value: false, title: "Langsung diterima", hint: "Dana masuk ke tujuan pada tanggal transfer" },
    { value: true, title: "Dana dalam perjalanan", hint: "Dana masuk ke tujuan saat Konfirmasi Diterima" }
  ];
  return (
    <Box role="radiogroup" aria-label="Waktu penerimaan dana" sx={{ display: "grid", gap: 1.25, gridTemplateColumns: { xs: "minmax(0, 1fr)", sm: "repeat(2, minmax(0, 1fr))" } }}>
      {opts.map((o) => {
        const selected = Boolean(inTransit) === o.value;
        return (
          <ButtonBase key={String(o.value)} role="radio" aria-checked={selected} onClick={() => onChange(o.value)} data-testid={o.value ? "trf-in-transit" : "trf-direct"}
            sx={{
              display: "flex", alignItems: "flex-start", gap: 1.25, textAlign: "left", p: 1.5, borderRadius: 1.5, border: "1px solid",
              borderColor: selected ? "primary.main" : "divider",
              boxShadow: selected ? `inset 0 0 0 1px ${theme.palette.primary.main}` : "none",
              bgcolor: selected ? alpha(theme.palette.primary.main, 0.06) : "background.paper",
              "&:hover": { borderColor: selected ? "primary.main" : "text.disabled" },
              "&.Mui-focusVisible": { outline: `2px solid ${alpha(theme.palette.primary.main, 0.5)}`, outlineOffset: 2 }
            }}>
            <Box aria-hidden sx={{ mt: "2px", width: 16, height: 16, flexShrink: 0, borderRadius: "50%", border: "1.5px solid", borderColor: selected ? "primary.main" : "divider", display: "grid", placeItems: "center" }}>
              {selected ? <Box sx={{ width: 8, height: 8, borderRadius: "50%", bgcolor: "primary.main" }} /> : null}
            </Box>
            <Box>
              <Typography variant="subtitle2" color={selected ? "primary.main" : "text.primary"}>{o.title}</Typography>
              <Typography variant="caption" color="text.secondary">{o.hint}</Typography>
            </Box>
          </ButtonBase>
        );
      })}
    </Box>
  );
}

/** Urutan dua langkah dana dalam perjalanan. */
export function TransitSteps({ outDate, source, target, transitCoa }) {
  const steps = [
    { title: `Ajukan · ${outDate}`, body: `Keluar dari ${source?.name || "dompet sumber"}, dicatat di ${transitCoa ? `${transitCoa.alias || transitCoa.kode} ${transitCoa.nama}` : "akun perantara"}.` },
    { title: "Konfirmasi Diterima", body: `Masuk ke ${target?.name || "dompet tujuan"} pada tanggal dana benar-benar diterima.` }
  ];
  return (
    <Stack spacing={0} mt={1.5}>
      {steps.map((s, i) => (
        <Stack key={s.title} direction="row" spacing={1.25}>
          <Stack alignItems="center" sx={{ width: 12 }}>
            <Box sx={{ width: 9, height: 9, mt: "5px", borderRadius: "50%", border: "1.5px solid", borderColor: i === 0 ? "primary.main" : "text.disabled", bgcolor: i === 0 ? "primary.main" : "transparent" }} />
            {i < steps.length - 1 ? <Box sx={{ flex: 1, width: "1px", bgcolor: "divider", my: 0.5 }} /> : null}
          </Stack>
          <Box pb={i < steps.length - 1 ? 1.25 : 0}>
            <Typography variant="caption" fontWeight={600} component="div">{s.title}</Typography>
            <Typography variant="caption" color="text.secondary" component="div">{s.body}</Typography>
          </Box>
        </Stack>
      ))}
    </Stack>
  );
}

const STATE_ICON = {
  ok: { Icon: TickCircle, color: "success.main", variant: "Bold" },
  todo: { Icon: InfoCircle, color: "text.disabled", variant: "Linear" },
  warn: { Icon: Warning2, color: "warning.main", variant: "Bold" },
  error: { Icon: CloseCircle, color: "error.main", variant: "Bold" }
};

/** Daftar kesiapan pengajuan. */
const trfReadyTestId = (key) => (key === "same-account" ? "trf-same-account" : `trf-ready-${key}`);

export function ReadinessList({ items, testIdFor = trfReadyTestId }) {
  return (
    <Stack spacing={1}>
      {items.map((it) => {
        const { Icon, color, variant } = STATE_ICON[it.state] || STATE_ICON.todo;
        return (
          <Stack key={it.key} direction="row" spacing={1} alignItems="flex-start" data-testid={testIdFor(it.key)}>
            <Box sx={{ color, display: "inline-flex", mt: "1px", flexShrink: 0 }}><Icon size={16} variant={variant} /></Box>
            <Box minWidth={0}>
              <Typography variant="caption" fontWeight={600} component="div" color={it.state === "todo" ? "text.secondary" : "text.primary"}>{it.label}</Typography>
              {it.hint ? (
                <Typography variant="caption" component="div" color={it.state === "error" ? "error.main" : it.state === "warn" ? "warning.dark" : "text.secondary"} sx={{ lineHeight: 1.4, wordBreak: "break-word" }}>
                  {it.hint}
                </Typography>
              ) : null}
            </Box>
          </Stack>
        );
      })}
    </Stack>
  );
}

/** Tabel ringkas perkiraan jurnal mkgkeu. */
export function JournalPreview({ journals, emptyText = "Tampil setelah sumber, tujuan, dan nominal diisi." }) {
  if (!journals.length) {
    return <Typography variant="caption" color="text.disabled" component="div">{emptyText}</Typography>;
  }
  const cell = { py: 0.5, fontSize: "0.75rem", ...NUM };
  return (
    <Stack spacing={1.5}>
      {journals.map((j) => (
        <Box key={j.key}>
          {journals.length > 1 ? (
            <Typography variant="caption" color="text.secondary" component="div" mb={0.5}>
              <Box component="span" fontWeight={600} color="text.primary">{j.title}</Box> · {j.when}
            </Typography>
          ) : null}
          <Box component="table" sx={{ width: "100%", tableLayout: "fixed", borderCollapse: "collapse", "& td": { borderTop: "1px solid", borderColor: "divider" } }}>
            <colgroup>
              <col />
              <col style={{ width: 82 }} />
              <col style={{ width: 82 }} />
            </colgroup>
            <Box component="thead">
              <Box component="tr" sx={{ "& th": { ...cell, color: "text.secondary", fontWeight: 500, textAlign: "left", pb: 0.5 } }}>
                <th>Akun</th>
                <Box component="th" sx={{ textAlign: "right !important" }}>Debit</Box>
                <Box component="th" sx={{ textAlign: "right !important" }}>Kredit</Box>
              </Box>
            </Box>
            <tbody>
              {j.lines.map((l, i) => (
                <tr key={`${j.key}-${i}`}>
                  <Box component="td" title={`${l.code} ${l.name}`.trim()} sx={{ ...cell, pr: 1, pl: l.credit ? 1.5 : 0, verticalAlign: "top" }}>
                    {l.code ? <Box sx={{ fontFamily: MONO, color: l.code === "—" ? "warning.main" : "text.primary", lineHeight: 1.5 }}>{l.code}</Box> : null}
                    {/* Tanpa kode (mis. baris ringkas / akun yang tidak tampil di layar ini): nama saja. */}
                    <Box sx={{ color: l.code ? "text.secondary" : "text.primary", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", lineHeight: l.code ? 1.4 : 1.5 }}>{l.name}</Box>
                  </Box>
                  <Box component="td" sx={{ ...cell, textAlign: "right", verticalAlign: "top" }}>{l.debit ? money(l.debit) : ""}</Box>
                  <Box component="td" sx={{ ...cell, textAlign: "right", verticalAlign: "top" }}>{l.credit ? money(l.credit) : ""}</Box>
                </tr>
              ))}
            </tbody>
          </Box>
        </Box>
      ))}
    </Stack>
  );
}

/** Ringkasan aliran dana: sumber (−) → tujuan (+). */
export function FlowSummary({ source, target, effect, roles }) {
  const row = (w, type, sign, amount, note) => (
    <Stack direction="row" spacing={1.25} alignItems="flex-start">
      <Box sx={{ width: 30, height: 30, borderRadius: 1, display: "grid", placeItems: "center", flexShrink: 0, border: "1px solid", borderColor: "divider", color: w ? "text.primary" : "text.disabled" }}>
        <WalletIcon type={type} size={16} />
      </Box>
      <Box flex={1} minWidth={0}>
        <Typography variant="body2" fontWeight={600} noWrap color={w ? "text.primary" : "text.disabled"}>{w?.name || (sign < 0 ? "Pilih sumber" : "Pilih tujuan")}</Typography>
        <Typography variant="caption" color="text.secondary" component="div" noWrap>{note}</Typography>
      </Box>
      <Typography variant="body2" fontWeight={600} sx={{ ...NUM, flexShrink: 0, color: amount ? (sign > 0 ? "success.main" : "text.primary") : "text.disabled" }}>
        {amount ? `${sign < 0 ? "−" : "+"}${money(amount)}` : "—"}
      </Typography>
    </Stack>
  );
  return (
    <Box data-testid="trf-effect">
      {row(source, roles.source, -1, effect.sourceOut, effect.feeSide === "SOURCE" ? "termasuk biaya admin" : "dana keluar")}
      <Box sx={{ ml: "14.5px", borderLeft: "1px dashed", borderColor: "divider", height: 14 }} />
      {row(target, roles.target, 1, effect.targetIn, effect.deferred ? "saat Konfirmasi Diterima" : effect.feeSide === "TARGET" ? "setelah biaya admin" : "dana masuk")}
    </Box>
  );
}

export function SummaryRow({ label, value, strong, muted }) {
  return (
    <Stack direction="row" justifyContent="space-between" alignItems="baseline" spacing={1}>
      <Typography variant="caption" color={muted ? "text.secondary" : "text.primary"} fontWeight={strong ? 600 : 400}>{label}</Typography>
      <Typography variant={strong ? "subtitle2" : "caption"} sx={NUM} color={value ? "text.primary" : "text.disabled"}>{value || "—"}</Typography>
    </Stack>
  );
}
