"use client";

import { useState } from "react";
import {
  Alert,
  Box,
  Button,
  Collapse,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  IconButton,
  Stack,
  TextField,
  Tooltip,
  Typography,
} from "@mui/material";
import { Add, ArrowDown2, ArrowUp2, DocumentText, Trash } from "iconsax-react";

import { formatRaw, parseInput } from "./NumberField";
import { money } from "./utils";

const DEFAULT_COLUMNS = [{ key: "description", label: "Keterangan", type: "text" }];
const MAX_ROWS = 500;

let detailSeq = 0;
export const newDetail = (extra = {}) => ({ key: `det-${Date.now()}-${++detailSeq}`, cells: {}, amount: "", ...extra });

/** Kolom rincian: template jenis jasa + kolom tambahan yang sudah berisi data (mis. jenis jasa diganti). */
export function detailColumns(templateColumns, details = []) {
  const columns = Array.isArray(templateColumns) && templateColumns.length ? templateColumns : DEFAULT_COLUMNS;
  const known = new Set(columns.map((c) => c.key));
  const extra = [];
  for (const d of details) {
    for (const key of Object.keys(d.cells || {})) {
      if (!known.has(key)) {
        known.add(key);
        extra.push({ key, label: key, type: "text" });
      }
    }
  }
  return [...columns, ...extra];
}

/** Jumlah kolom Nilai dalam sen (integer) — dihitung tanpa galat pecahan. */
export const detailsTotalCents = (details = []) => details.reduce((sum, d) => sum + (d.amount === "" || d.amount === "-" ? 0 : Math.round(Number(d.amount) * 100) || 0), 0);
export const centsToRaw = (cents) => {
  const negative = cents < 0;
  const abs = Math.abs(cents);
  return `${negative ? "-" : ""}${Math.floor(abs / 100)}.${String(abs % 100).padStart(2, "0")}`;
};

/**
 * Angka dari sel Excel yang ditempel → angka mentah ("1234567.89"), atau null bila bukan angka.
 * Menerima format Indonesia (1.234.567,89) dan Inggris (1,234,567.89), "Rp", negatif (-1.000 / (1.000)), "-" = 0.
 */
export function parseAmount(text) {
  let t = String(text ?? "").replace(/rp/gi, "").replace(/\s/g, "");
  if (!t) return null;
  if (t === "-") return "0";
  let negative = false;
  if (/^\(.*\)$/.test(t)) {
    negative = true;
    t = t.slice(1, -1);
  }
  if (t.startsWith("-")) {
    negative = !negative;
    t = t.slice(1);
  }
  if (!/^[\d.,]+$/.test(t) || !/\d/.test(t)) return null;
  let intPart = t;
  let frac = "";
  const lastDot = t.lastIndexOf(".");
  const lastComma = t.lastIndexOf(",");
  if (lastDot >= 0 && lastComma >= 0) {
    const sep = Math.max(lastDot, lastComma);
    intPart = t.slice(0, sep);
    frac = t.slice(sep + 1);
  } else {
    const sep = lastComma >= 0 ? "," : lastDot >= 0 ? "." : null;
    const parts = sep ? t.split(sep) : [t];
    // Satu pemisah dengan 3 digit di belakang = ribuan (780.000); selain itu desimal (2896.79 / 1,5).
    if (parts.length === 2 && parts[1].length !== 3) {
      intPart = parts[0];
      frac = parts[1];
    }
  }
  intPart = intPart.replace(/[.,]/g, "") || "0";
  if (!/^\d*$/.test(frac)) return null;
  let value = frac ? `${intPart}.${frac}` : intPart;
  if (frac.length > 2) value = (Math.round(Number(value) * 100) / 100).toFixed(2);
  value = value.replace(/^0+(?=\d)/, "");
  return negative && Number(value) !== 0 ? `-${value}` : value;
}

/** Template HM (Sewa Alat): kolom yang dihitung otomatis. */
const HM_KEYS = ["hm_start", "hm_end", "hours", "rate"];
export const hasHmCalc = (columns = []) => {
  const keys = new Set(columns.map((c) => c.key));
  return HM_KEYS.every((k) => keys.has(k));
};

const cellCents = (value) => {
  const raw = parseAmount(value);
  return raw === null ? null : Math.round(Number(raw) * 100);
};

/** Sen → teks jumlah jam gaya Indonesia tanpa nol berlebih (2160 → "21,6"). */
const hoursText = (cents) => (cents / 100).toFixed(2).replace(/\.?0+$/, "").replace(".", ",");

/**
 * Perubahan sel rincian → patch baris. Untuk template HM:
 * HM Awal/HM Akhir diubah → Total HM = HM Akhir − HM Awal;
 * HM Awal/HM Akhir/Total HM/Tarif diubah → Nilai = Total HM × Tarif/Jam (dibulatkan 2 desimal).
 * Nilai tetap bisa diubah manual; nilai manual baru tertimpa bila salah satu kolom sumber diubah lagi.
 */
export function cellChangePatch(columns, cells, changedKey) {
  if (!hasHmCalc(columns) || !HM_KEYS.includes(changedKey)) return { cells };
  const next = { ...cells };
  if (changedKey === "hm_start" || changedKey === "hm_end") {
    const start = cellCents(next.hm_start);
    const end = cellCents(next.hm_end);
    if (start === null || end === null) return { cells: next };
    next.hours = hoursText(end - start);
  }
  const hours = cellCents(next.hours);
  const rate = cellCents(next.rate);
  if (hours === null || rate === null) return { cells: next };
  const product = BigInt(hours) * BigInt(rate); // jam × tarif × 10.000
  const cents = (product + (product < 0n ? -50n : 50n)) / 100n;
  return { cells: next, amount: centsToRaw(Number(cents)) };
}

/** Baris teks tempelan (tab-separated) → rincian. Kolom berurutan sesuai tabel; sel TERAKHIR tiap baris = Nilai. */
export function parsePasted(text, columns) {
  const rows = String(text || "")
    .split(/\r?\n/)
    .map((r) => r.replace(/\s+$/, ""))
    .filter((r) => r.trim());
  const details = [];
  const invalid = [];
  rows.forEach((row, i) => {
    const cells = row.split("\t").map((c) => c.trim());
    const amount = parseAmount(cells[cells.length - 1]);
    if (amount === null) {
      invalid.push(i + 1);
      return;
    }
    const values = {};
    columns.forEach((c, ci) => {
      if (ci < cells.length - 1 && cells[ci]) values[c.key] = cells[ci].slice(0, 120);
    });
    details.push(newDetail({ cells: values, amount }));
  });
  return { details, invalid, total: rows.length };
}

/** Input Nilai: format ribuan Indonesia, boleh negatif. */
function AmountInput({ value, onChange, ...props }) {
  const display = value === "-" ? "-" : formatRaw(value);
  return (
    <TextField
      {...props}
      value={display}
      onChange={(e) => {
        const text = e.target.value;
        const negative = /^\s*-/.test(text);
        const raw = parseInput(text.replace(/-/g, ""), 2);
        onChange(negative ? (raw ? `-${raw}` : "-") : raw);
      }}
      inputProps={{ inputMode: "decimal", style: { textAlign: "right" }, ...(props.inputProps || {}) }}
    />
  );
}

function PasteDialog({ open, columns, hasRows, onClose, onApply }) {
  const [text, setText] = useState("");
  const parsed = parsePasted(text, columns);
  const totalCents = detailsTotalCents(parsed.details);
  const close = () => {
    setText("");
    onClose();
  };
  const apply = (mode) => {
    onApply(parsed.details, mode);
    close();
  };
  return (
    <Dialog open={open} onClose={close} maxWidth="md" fullWidth>
      <DialogTitle>Tempel rincian dari Excel</DialogTitle>
      <DialogContent>
        <Stack spacing={1.5}>
          <Typography variant="body2">
            Salin baris dari Excel lalu tempel di bawah. Urutan kolom: <b>{[...columns.map((c) => c.label), "Nilai"].join(" · ")}</b>. Sel terakhir setiap baris dibaca sebagai <b>Nilai</b>; kolom yang tidak ada boleh dilewati.
          </Typography>
          <Alert severity="info" sx={{ py: 0 }}>
            Pastikan kolom Nilai di Excel menampilkan 2 desimal sebelum disalin — angka yang disembunyikan format sel tidak ikut tersalin.
          </Alert>
          <TextField
            multiline
            minRows={8}
            maxRows={16}
            fullWidth
            autoFocus
            placeholder={"M 57\tSK200-10\t1 - 4 Nov\t3211,2\t3232,8\t21,6\t275.000\t5.940.000"}
            value={text}
            onChange={(e) => setText(e.target.value)}
            inputProps={{ "aria-label": "Teks tempelan rincian", style: { fontFamily: "monospace", fontSize: 13 } }}
          />
          {text.trim() ? (
            <Typography variant="body2" color={parsed.invalid.length ? "error" : "text.secondary"}>
              {parsed.details.length} baris terbaca · total Rp {money(totalCents / 100)}
              {parsed.invalid.length ? ` · ${parsed.invalid.length} baris dilewati karena Nilai bukan angka (baris ${parsed.invalid.slice(0, 10).join(", ")})` : ""}
            </Typography>
          ) : null}
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button onClick={close}>Batal</Button>
        {hasRows ? (
          <Button variant="outlined" onClick={() => apply("append")} disabled={!parsed.details.length}>
            Tambahkan ke rincian
          </Button>
        ) : null}
        <Button variant="contained" onClick={() => apply("replace")} disabled={!parsed.details.length}>
          {hasRows ? "Ganti semua rincian" : "Pakai rincian"}
        </Button>
      </DialogActions>
    </Dialog>
  );
}

const cellSx = { px: 0.75, py: 0.25, borderBottom: "1px solid", borderColor: "divider", verticalAlign: "middle" };

/**
 * Rincian item invoice — input saja, tanpa rumus. Kolom mengikuti template jenis jasa; kolom Nilai dijumlahkan
 * menjadi Tot. Harga item.
 */
export default function LineDetails({ lineNo, columns: templateColumns, details, onChange }) {
  const [open, setOpen] = useState(details.length > 0);
  const [pasteOpen, setPasteOpen] = useState(false);
  const columns = detailColumns(templateColumns, details);
  const totalCents = detailsTotalCents(details);

  const update = (index, patch) => onChange(details.map((d, i) => (i === index ? { ...d, ...patch } : d)));
  const hmCalc = hasHmCalc(columns);
  const setCell = (index, key, value) => update(index, cellChangePatch(columns, { ...details[index].cells, [key]: value.slice(0, 120) }, key));
  const addRow = () => {
    setOpen(true);
    onChange([...details, newDetail()]);
  };
  const removeRow = (index) => onChange(details.filter((_, i) => i !== index));
  const applyPaste = (rows, mode) => {
    setOpen(true);
    onChange((mode === "append" ? [...details, ...rows] : rows).slice(0, MAX_ROWS));
  };

  return (
    <Box data-testid="invoice-line-details" sx={{ border: "1px dashed", borderColor: "divider", borderRadius: 1.5, px: 1.25, py: 0.75 }}>
      <Stack direction="row" alignItems="center" justifyContent="space-between" flexWrap="wrap" useFlexGap spacing={1}>
        <Button
          size="small"
          color="inherit"
          onClick={() => setOpen((v) => !v)}
          endIcon={open ? <ArrowUp2 size={14} /> : <ArrowDown2 size={14} />}
          aria-expanded={open}
          aria-label={`Rincian baris ${lineNo}`}
          sx={{ fontWeight: 600 }}
        >
          Rincian {details.length ? `(${details.length} baris · Rp ${money(totalCents / 100)})` : "(opsional)"}
        </Button>
        <Stack direction="row" spacing={1}>
          <Button size="small" startIcon={<DocumentText size={16} />} onClick={() => setPasteOpen(true)}>
            Tempel dari Excel
          </Button>
          <Button size="small" startIcon={<Add size={16} />} onClick={addRow} disabled={details.length >= MAX_ROWS}>
            Tambah rincian
          </Button>
        </Stack>
      </Stack>

      <Collapse in={open && details.length > 0} unmountOnExit>
        <Box sx={{ overflowX: "auto", mt: 0.5 }}>
          <Box component="table" sx={{ width: "100%", borderCollapse: "collapse", "& th": { ...cellSx, fontWeight: 600, fontSize: 12, color: "text.secondary", whiteSpace: "nowrap", textAlign: "left" } }}>
            <Box component="thead">
              <Box component="tr">
                <Box component="th" sx={{ width: 32 }}>#</Box>
                {columns.map((c) => (
                  <Box component="th" key={c.key} sx={{ textAlign: c.type === "number" ? "right !important" : "left" }}>
                    {c.label}
                  </Box>
                ))}
                <Box component="th" sx={{ textAlign: "right !important", minWidth: 150 }}>
                  Nilai (Rp)
                </Box>
                <Box component="th" sx={{ width: 36 }} />
              </Box>
            </Box>
            <Box component="tbody">
              {details.map((d, index) => (
                <Box component="tr" key={d.key}>
                  <Box component="td" sx={{ ...cellSx, fontSize: 12, color: "text.secondary" }}>
                    {index + 1}
                  </Box>
                  {columns.map((c) => (
                    <Box component="td" key={c.key} sx={cellSx}>
                      <TextField
                        variant="standard"
                        size="small"
                        fullWidth
                        value={d.cells?.[c.key] ?? ""}
                        onChange={(e) => setCell(index, c.key, e.target.value)}
                        inputProps={{
                          "aria-label": `${c.label} rincian ${index + 1}`,
                          inputMode: c.type === "number" ? "decimal" : undefined,
                          style: { textAlign: c.type === "number" ? "right" : "left", fontSize: 13, minWidth: c.type === "number" ? 70 : 90 },
                        }}
                      />
                    </Box>
                  ))}
                  <Box component="td" sx={cellSx}>
                    <AmountInput
                      variant="standard"
                      size="small"
                      fullWidth
                      value={d.amount}
                      onChange={(v) => update(index, { amount: v })}
                      error={d.amount === "" || d.amount === "-"}
                      inputProps={{ "aria-label": `Nilai rincian ${index + 1}`, style: { textAlign: "right", fontSize: 13, minWidth: 120 } }}
                    />
                  </Box>
                  <Box component="td" sx={cellSx}>
                    <Tooltip title={`Hapus rincian ${index + 1}`}>
                      <IconButton size="small" color="error" aria-label={`Hapus rincian ${index + 1}`} onClick={() => removeRow(index)}>
                        <Trash size={16} />
                      </IconButton>
                    </Tooltip>
                  </Box>
                </Box>
              ))}
            </Box>
          </Box>
        </Box>
        {hmCalc ? (
          <Typography variant="caption" color="text.secondary" display="block" mt={0.5}>
            Total HM = HM Akhir − HM Awal dan Nilai = Total HM × Tarif/Jam dihitung otomatis; Nilai tetap bisa diubah manual.
          </Typography>
        ) : null}
        <Stack direction="row" justifyContent="space-between" alignItems="center" mt={0.75}>
          <Button size="small" color="error" onClick={() => onChange([])}>
            Hapus semua rincian
          </Button>
          <Typography variant="body2">
            Jumlah rincian: <b>Rp {money(totalCents / 100)}</b>
          </Typography>
        </Stack>
      </Collapse>

      <PasteDialog open={pasteOpen} columns={columns} hasRows={details.length > 0} onClose={() => setPasteOpen(false)} onApply={applyPaste} />
    </Box>
  );
}

/** Tampilan rincian (baca saja) untuk halaman detail invoice. */
export function DetailsView({ columns: templateColumns, details = [] }) {
  const [open, setOpen] = useState(false);
  if (!details.length) return null;
  const columns = detailColumns(templateColumns, details);
  const totalCents = detailsTotalCents(details.map((d) => ({ amount: String(d.amount) })));
  return (
    <Box mt={0.75}>
      <Button size="small" color="inherit" onClick={() => setOpen((v) => !v)} endIcon={open ? <ArrowUp2 size={14} /> : <ArrowDown2 size={14} />} aria-expanded={open} sx={{ px: 0.5 }}>
        Rincian ({details.length} baris · Rp {money(totalCents / 100)})
      </Button>
      <Collapse in={open} unmountOnExit>
        <Box sx={{ overflowX: "auto" }}>
          <Box component="table" sx={{ width: "100%", borderCollapse: "collapse", fontSize: 13, "& th": { ...cellSx, fontWeight: 600, fontSize: 12, color: "text.secondary", whiteSpace: "nowrap", textAlign: "left" } }}>
            <Box component="thead">
              <Box component="tr">
                <Box component="th">#</Box>
                {columns.map((c) => (
                  <Box component="th" key={c.key} sx={{ textAlign: c.type === "number" ? "right !important" : "left" }}>
                    {c.label}
                  </Box>
                ))}
                <Box component="th" sx={{ textAlign: "right !important" }}>
                  Nilai (Rp)
                </Box>
              </Box>
            </Box>
            <Box component="tbody">
              {details.map((d, i) => (
                <Box component="tr" key={i}>
                  <Box component="td" sx={{ ...cellSx, color: "text.secondary" }}>
                    {i + 1}
                  </Box>
                  {columns.map((c) => (
                    <Box component="td" key={c.key} sx={{ ...cellSx, textAlign: c.type === "number" ? "right" : "left", whiteSpace: "nowrap" }}>
                      {d.cells?.[c.key] || ""}
                    </Box>
                  ))}
                  <Box component="td" sx={{ ...cellSx, textAlign: "right", whiteSpace: "nowrap", fontWeight: 600 }}>
                    {money(d.amount)}
                  </Box>
                </Box>
              ))}
            </Box>
          </Box>
        </Box>
      </Collapse>
    </Box>
  );
}
