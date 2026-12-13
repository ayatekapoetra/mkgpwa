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
import { Add, ArrowDown2, ArrowRight2, ArrowUp2, DocumentDownload, DocumentUpload, Trash } from "iconsax-react";
import { openNotification } from "api/notification";

import { formatRaw, parseInput } from "./NumberField";
import { money } from "./utils";
import { AMOUNT_HEADER, MAX_IMPORT_ROWS, downloadTemplate, parseRincianRows, readWorkbookRows, templateFileName } from "./RincianExcel";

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

/** Pilihan aksi tombol "Format & Upload Excel": unduh format atau upload file yang sudah diisi. */
function ExcelChoiceDialog({ open, meta, onClose, onDownload, onUpload }) {
  const options = [
    {
      key: "download",
      icon: DocumentDownload,
      color: "primary",
      title: "Unduh format Excel",
      text: (
        <>
          File <b>{templateFileName(meta)}</b> dengan kolom sesuai jenis jasa. Isi sheet <b>Rincian</b>, lalu kembali untuk upload.
        </>
      ),
      onClick: onDownload,
    },
    {
      key: "upload",
      icon: DocumentUpload,
      color: "success",
      title: "Upload file Excel",
      text: "Sudah punya file yang diisi? Pilih file .xlsx / .xls / .csv, cek pratinjau, lalu pakai sebagai rincian.",
      onClick: onUpload,
    },
  ];
  return (
    <Dialog open={open} onClose={onClose} maxWidth="xs" fullWidth>
      <DialogTitle>Rincian dari Excel</DialogTitle>
      <DialogContent>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>
          Apa yang ingin Anda lakukan?
        </Typography>
        <Stack spacing={1.25}>
          {options.map(({ key, icon: Icon, color, title, text, onClick }) => (
            <Box
              key={key}
              component="button"
              type="button"
              onClick={onClick}
              data-testid={`excel-choice-${key}`}
              sx={{
                all: "unset",
                boxSizing: "border-box",
                width: "100%",
                display: "flex",
                alignItems: "center",
                gap: 1.5,
                p: 1.5,
                border: "1px solid",
                borderColor: "divider",
                borderRadius: 2,
                cursor: "pointer",
                transition: "border-color 150ms ease, background-color 150ms ease",
                "&:hover, &:focus-visible": { borderColor: `${color}.main`, bgcolor: "action.hover" },
              }}
            >
              <Box sx={{ width: 40, height: 40, flexShrink: 0, borderRadius: 1.5, display: "grid", placeItems: "center", bgcolor: `${color}.lighter`, color: `${color}.main` }}>
                <Icon size={22} variant="Bulk" />
              </Box>
              <Box sx={{ flex: 1, minWidth: 0 }}>
                <Typography variant="subtitle2">{title}</Typography>
                <Typography variant="caption" color="text.secondary">
                  {text}
                </Typography>
              </Box>
              <ArrowRight2 size={16} />
            </Box>
          ))}
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Batal</Button>
      </DialogActions>
    </Dialog>
  );
}

/**
 * Dialog upload Excel rincian. Format bisa diunduh dari sini bila belum punya.
 * File dibaca di browser (tidak dikirim ke server) lalu dipratinjau sebelum dipakai.
 */
function ExcelDialog({ open, columns, meta, hasRows, onClose, onApply }) {
  const [parsed, setParsed] = useState(null);
  const [fileName, setFileName] = useState("");
  const [error, setError] = useState("");
  const [reading, setReading] = useState(false);
  const [dragging, setDragging] = useState(false);
  const hmCalc = hasHmCalc(columns);

  const reset = () => {
    setParsed(null);
    setFileName("");
    setError("");
    setDragging(false);
  };
  const close = () => {
    reset();
    onClose();
  };
  const readFile = async (file) => {
    if (!file) return;
    reset();
    setFileName(file.name);
    if (!/\.(xlsx|xls|csv)$/i.test(file.name)) {
      setError("Format file harus .xlsx, .xls, atau .csv.");
      return;
    }
    setReading(true);
    try {
      const raw = readWorkbookRows(await file.arrayBuffer());
      const result = parseRincianRows(raw, columns, {
        parseText: parseAmount,
        // Sewa alat: Nilai kosong dihitung dari HM Akhir − HM Awal (atau Total HM) × Tarif/Jam.
        complete: hmCalc ? (cells) => cellChangePatch(columns, cells, cells.hm_start && cells.hm_end ? "hm_end" : "hours") : null,
      });
      if (!result.rows.length && !result.invalid.length) setError("Tidak ada baris rincian di file ini.");
      setParsed(result);
    } catch (err) {
      setError(`File tidak dapat dibaca: ${err?.message || "format tidak dikenali"}.`);
    } finally {
      setReading(false);
    }
  };
  const apply = (mode) => {
    onApply(parsed.rows.map((r) => newDetail({ cells: r.cells, amount: r.amount })), mode);
    close();
  };

  const rows = parsed?.rows || [];
  const totalCents = detailsTotalCents(rows);
  const preview = rows.slice(0, 5);
  const previewCols = columns.filter((c) => preview.some((r) => r.cells[c.key]));

  return (
    <Dialog open={open} onClose={close} maxWidth="md" fullWidth>
      <DialogTitle>Upload rincian dari Excel</DialogTitle>
      <DialogContent>
        <Stack spacing={1.5}>
          <Alert
            severity="info"
            sx={{ py: 0 }}
            action={
              <Button size="small" color="inherit" startIcon={<DocumentDownload size={16} />} onClick={() => downloadTemplate(columns, meta)}>
                Unduh format
              </Button>
            }
          >
            Gunakan format <b>{templateFileName(meta)}</b>. Isi sheet <b>Rincian</b> mulai baris 2 (kolom <b>{AMOUNT_HEADER}</b> wajib angka), simpan, lalu unggah di sini.
          </Alert>

          <Box
            component="label"
            onDragOver={(e) => {
              e.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragging(false);
              readFile(e.dataTransfer.files?.[0]);
            }}
            sx={{
              display: "block",
              border: "1px dashed",
              borderColor: dragging ? "primary.main" : "divider",
              bgcolor: dragging ? "action.hover" : "transparent",
              borderRadius: 1.5,
              p: 2.5,
              textAlign: "center",
              cursor: "pointer",
            }}
          >
            <input
              hidden
              type="file"
              accept=".xlsx,.xls,.csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel,text/csv"
              aria-label="Pilih file Excel rincian"
              onChange={(e) => {
                readFile(e.target.files?.[0]);
                e.target.value = "";
              }}
            />
            <DocumentUpload size={28} />
            <Typography variant="body2" sx={{ mt: 0.5 }}>
              {reading ? "Membaca file…" : fileName ? `File: ${fileName} — klik untuk mengganti` : "Klik untuk memilih file, atau seret file Excel ke sini"}
            </Typography>
            <Typography variant="caption" color="text.secondary">
              .xlsx / .xls / .csv · maksimal {MAX_IMPORT_ROWS} baris · file hanya dibaca di browser
            </Typography>
          </Box>

          {error ? <Alert severity="error">{error}</Alert> : null}

          {parsed && rows.length ? (
            <>
              <Typography variant="body2">
                <b>{rows.length}</b> baris terbaca · total <b>Rp {money(totalCents / 100)}</b>
              </Typography>
              <Box sx={{ overflowX: "auto" }}>
                <Box component="table" sx={{ width: "100%", borderCollapse: "collapse", fontSize: 12, "& th, & td": { ...cellSx, whiteSpace: "nowrap" }, "& th": { fontWeight: 600, color: "text.secondary", textAlign: "left" } }}>
                  <Box component="thead">
                    <Box component="tr">
                      <Box component="th">Baris</Box>
                      {previewCols.map((c) => (
                        <Box component="th" key={c.key}>
                          {c.label}
                        </Box>
                      ))}
                      <Box component="th" sx={{ textAlign: "right !important" }}>
                        Nilai (Rp)
                      </Box>
                    </Box>
                  </Box>
                  <Box component="tbody">
                    {preview.map((r) => (
                      <Box component="tr" key={r.line}>
                        <Box component="td" sx={{ color: "text.secondary" }}>
                          {r.line}
                        </Box>
                        {previewCols.map((c) => (
                          <Box component="td" key={c.key} sx={{ textAlign: c.type === "number" ? "right" : "left" }}>
                            {r.cells[c.key] || ""}
                          </Box>
                        ))}
                        <Box component="td" sx={{ textAlign: "right", fontWeight: 600 }}>
                          {money(r.amount)}
                        </Box>
                      </Box>
                    ))}
                  </Box>
                </Box>
              </Box>
              {rows.length > preview.length ? (
                <Typography variant="caption" color="text.secondary">
                  Menampilkan {preview.length} dari {rows.length} baris.
                </Typography>
              ) : null}
            </>
          ) : null}

          {parsed && !parsed.headerFound ? (
            <Alert severity="warning" sx={{ py: 0 }}>
              Judul kolom tidak dikenali — kolom dibaca berurutan dan sel terakhir setiap baris dianggap Nilai. Sebaiknya gunakan format yang diunduh.
            </Alert>
          ) : null}
          {parsed?.invalid.length ? (
            <Alert severity="warning" sx={{ py: 0 }}>
              {parsed.invalid.length} baris dilewati karena Nilai kosong/bukan angka (baris Excel {parsed.invalid.slice(0, 10).join(", ")}
              {parsed.invalid.length > 10 ? ", …" : ""}).
            </Alert>
          ) : null}
          {parsed?.skipped ? (
            <Typography variant="caption" color="text.secondary">
              {parsed.skipped} baris TOTAL/JUMLAH diabaikan.
            </Typography>
          ) : null}
          {parsed?.truncated ? (
            <Alert severity="warning" sx={{ py: 0 }}>
              File berisi lebih dari {MAX_IMPORT_ROWS} baris; hanya {MAX_IMPORT_ROWS} baris pertama yang dibaca.
            </Alert>
          ) : null}
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button onClick={close}>Batal</Button>
        {hasRows ? (
          <Button variant="outlined" onClick={() => apply("append")} disabled={!rows.length}>
            Tambahkan ke rincian
          </Button>
        ) : null}
        <Button variant="contained" onClick={() => apply("replace")} disabled={!rows.length}>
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
export default function LineDetails({ lineNo, columns: templateColumns, itemName = "", itemCode = "", details, onChange }) {
  const [open, setOpen] = useState(details.length > 0);
  const [excelOpen, setExcelOpen] = useState(false);
  const [choiceOpen, setChoiceOpen] = useState(false);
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
  const meta = { itemName, itemCode };
  // Tombol Excel: user memilih unduh format (sesuai kolom jenis jasa) atau upload file yang sudah diisi.
  const downloadExcel = () => {
    setChoiceOpen(false);
    try {
      downloadTemplate(columns, meta);
      openNotification({ open: true, title: "Format diunduh", message: `${templateFileName(meta)} — isi sheet Rincian lalu upload kembali.`, alert: { color: "success" } });
    } catch (err) {
      openNotification({ open: true, title: "Gagal", message: `Format Excel gagal diunduh: ${err?.message || "coba lagi"}.`, alert: { color: "error" } });
    }
  };
  const uploadExcel = () => {
    setChoiceOpen(false);
    setExcelOpen(true);
  };
  const applyExcel = (rows, mode) => {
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
          <Tooltip title="Unduh format Excel sesuai kolom jenis jasa, atau upload file yang sudah diisi">
            <Button size="small" startIcon={<DocumentDownload size={16} />} onClick={() => setChoiceOpen(true)}>
              Format &amp; Upload Excel
            </Button>
          </Tooltip>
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

      <ExcelChoiceDialog open={choiceOpen} meta={meta} onClose={() => setChoiceOpen(false)} onDownload={downloadExcel} onUpload={uploadExcel} />
      <ExcelDialog open={excelOpen} columns={columns} meta={meta} hasRows={details.length > 0} onClose={() => setExcelOpen(false)} onApply={applyExcel} />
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
