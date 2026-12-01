"use client";

import { Alert, Autocomplete, Box, Button, Chip, Grid, IconButton, MenuItem, Stack, TextField, Tooltip, Typography } from "@mui/material";
import { Add, Trash } from "iconsax-react";

import LineDetails, { centsToRaw, detailsTotalCents } from "./LineDetails";
import NumberField from "./NumberField";
import { money, PPH_LABELS } from "./utils";

let lineSeq = 0;

/** Baris kosong form invoice. `key` hanya untuk React, tidak dikirim ke server. */
export const newLine = (extra = {}) => ({
  key: `line-${Date.now()}-${++lineSeq}`,
  revenue_item_code: "",
  service_code: "",
  description: "",
  qty: "1",
  uom: "LS",
  unit_price: "",
  sbu_qualification: "",
  minimum_charge: "",
  discount: "",
  gross_up_factor: "",
  details: [],
  ...extra,
});

/** Patch baris saat rincian berubah: Tot. Harga = Σ Nilai rincian (1 LS × jumlah). Tanpa rincian, Tot. Harga diisi manual. */
export const detailsPatch = (details) =>
  details.length ? { details, qty: "1", uom: "LS", unit_price: centsToRaw(detailsTotalCents(details)) } : { details: [] };

/**
 * Versi saat ini: Qty, Satuan, dan Harga Satuan disembunyikan sementara — pengguna langsung mengisi Tot. Harga.
 * Baris tetap dikirim sebagai 1 LS × Tot. Harga sehingga mode qty × harga bisa diaktifkan lagi (ubah ke false).
 */
const TOTAL_PRICE_ONLY = true;

/** Nilai input Tot. Harga: harga satuan bila qty 1, selain itu (data lama) hasil qty × harga. */
const totalPriceValue = (line) => {
  if (line.unit_price === "" || line.unit_price === null || line.unit_price === undefined) return "";
  return Number(line.qty) === 1 ? String(line.unit_price) : String(localBase(line));
};

/** Perkiraan nilai baris di browser (qty × harga, 2 desimal) sebelum pratinjau server tersedia. */
const localBase = (line) => {
  const qty = Number(line.qty);
  const price = Number(line.unit_price);
  return Number.isFinite(qty) && Number.isFinite(price) ? Math.round(qty * price * 100) / 100 : 0;
};

/** Pilihan jenis jasa: hanya kategori divisi terpilih; semua bila divisi belum dipilih/tidak punya daftar. */
export function revenueItemChoices(items, divisionCode) {
  const own = items.filter((i) => i.division_code === divisionCode);
  return own.length ? own : items;
}

/**
 * Patch baris saat jenis jasa dipilih: kode jasa pajak, satuan bawaan, dan uraian (bila masih bawaan).
 * Mengembalikan baris baru.
 */
export function applyRevenueItem(line, item, prevItem) {
  const descriptionIsDefault = !line.description || (prevItem && line.description === prevItem.name);
  const serviceCode = item?.service_code || "";
  const uomWasDefault = !line.uom || (prevItem?.default_uom && line.uom === prevItem.default_uom);
  return {
    ...line,
    revenue_item_code: item?.code || "",
    service_code: serviceCode,
    description: descriptionIsDefault ? item?.name || "" : line.description,
    uom: TOTAL_PRICE_ONLY ? "LS" : item?.default_uom || (uomWasDefault ? "LS" : line.uom),
    sbu_qualification: serviceCode === "KONSTRUKSI" ? line.sbu_qualification : "",
  };
}

export default function LineItems({ lines, options, divisionCode, lineErrors, previewLines, previewing, keyword, onChangeLine, onSelectItem, onAdd, onRemove }) {
  const items = options.revenue_items || [];
  const itemsByCode = new Map(items.map((i) => [i.code, i]));
  const choices = revenueItemChoices(items, divisionCode);
  const division = options.divisions.find((d) => d.code === divisionCode);
  const filtered = choices.length !== items.length;
  const total = lines.reduce((sum, line, i) => sum + (previewing || !previewLines?.[i] ? localBase(line) : Number(previewLines[i].line_base) || 0), 0);

  return (
    <Stack spacing={1.5}>
      <Typography variant="caption" color="text.secondary">
        {filtered ? `Jenis jasa divisi ${division?.prefix || divisionCode} (${division?.name || ""}).` : "Pilih divisi untuk menyaring jenis jasa; divisi terisi otomatis dari jenis jasa pertama."}
      </Typography>

      {lines.map((line, index) => {
        const no = index + 1;
        const item = itemsByCode.get(line.revenue_item_code) || null;
        const service = options.service_codes.find((s) => s.code === line.service_code) || null;
        const errors = lineErrors[no] || [];
        const hasDetails = (line.details || []).length > 0;
        const previewLine = !previewing ? previewLines?.[index] : null;
        const base = previewLine ? Number(previewLine.line_base) || 0 : localBase(line);
        const pph = previewLine?.pph_amount ? Number(previewLine.pph_amount) : 0;
        const legacy = [
          line.minimum_charge ? `Min. ${money(line.minimum_charge)}` : null,
          Number(line.discount) ? `Diskon ${money(line.discount)}` : null,
          line.gross_up_factor ? `Gross-up ${String(line.gross_up_factor).replace(".", ",")}` : null,
        ].filter(Boolean);

        return (
          <Box
            key={line.key}
            data-testid="invoice-line"
            sx={{ border: "1px solid", borderColor: errors.length ? "error.light" : "divider", borderRadius: 2, p: 1.5 }}
          >
            <Stack direction="row" alignItems="center" justifyContent="space-between" mb={1.25}>
              <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap" useFlexGap>
                <Typography variant="subtitle2" fontWeight={700}>
                  Baris {no}
                </Typography>
                {service ? (
                  <Chip
                    size="small"
                    variant="outlined"
                    label={`${service.code}${service.pph_type ? ` · ${PPH_LABELS[service.pph_type] || service.pph_type}` : ""}`}
                  />
                ) : null}
                {item?.needs_tax_confirmation ? <Chip size="small" color="warning" variant="outlined" label="Perlu konfirmasi pajak" /> : null}
                {legacy.map((label) => (
                  <Chip key={label} size="small" variant="outlined" label={label} />
                ))}
              </Stack>
              <Tooltip title={lines.length > 1 ? `Hapus baris ${no}` : "Minimal satu baris"}>
                <span>
                  <IconButton size="small" color="error" aria-label={`Hapus baris ${no}`} disabled={lines.length <= 1} onClick={() => onRemove(index)}>
                    <Trash size={18} />
                  </IconButton>
                </span>
              </Tooltip>
            </Stack>

            <Grid container spacing={2.5}>
              <Grid item xs={12} md={5}>
                <Autocomplete
                  options={choices}
                  groupBy={(o) => o.category_name}
                  value={item}
                  onChange={(_, value) => onSelectItem(index, value)}
                  getOptionLabel={(o) => o?.name || ""}
                  isOptionEqualToValue={(a, b) => a?.code === b?.code}
                  renderOption={(props, o) => (
                    <li {...props} key={o.code}>
                      <Box>
                        <Typography variant="body2">{o.name}</Typography>
                        <Typography variant="caption" color="text.secondary">
                          {o.code} · {o.service_code}
                          {o.default_uom ? ` · per ${o.default_uom}` : ""}
                        </Typography>
                      </Box>
                    </li>
                  )}
                  renderInput={(p) => (
                    <TextField
                      {...p}
                      required
                      size="small"
                      label="Jenis Jasa"
                      helperText={!item && line.service_code ? `Data lama: ${line.service_code} — pilih jenis jasa` : item ? item.code : ""}
                    />
                  )}
                />
              </Grid>
              <Grid item xs={12} md={7}>
                <TextField
                  fullWidth
                  required
                  size="small"
                  label="Uraian (tampil di faktur pajak)"
                  value={line.description}
                  onChange={(e) => onChangeLine(index, { description: e.target.value.slice(0, 255) })}
                  helperText={keyword ? `Wajib memuat kata "${keyword}"` : `${line.description.length}/255`}
                />
              </Grid>
              {item?.needs_tax_confirmation ? (
                <Grid item xs={12} sm={8}>
                  <TextField
                    select
                    fullWidth
                    size="small"
                    label="Perlakuan pajak"
                    value={line.service_code || item.service_code}
                    onChange={(e) => onChangeLine(index, { service_code: e.target.value, sbu_qualification: e.target.value === "KONSTRUKSI" ? line.sbu_qualification : "" })}
                    helperText={item.note || "Belum dikonfirmasi tim pajak — ubah bila perlakuannya berbeda"}
                  >
                    {options.service_codes.map((s) => (
                      <MenuItem key={s.code} value={s.code}>
                        {s.code} — {s.name}
                      </MenuItem>
                    ))}
                  </TextField>
                </Grid>
              ) : null}
              {TOTAL_PRICE_ONLY ? (
                <Grid item xs={12} md={4}>
                  <NumberField
                    fullWidth
                    required
                    size="small"
                    label="Tot. Harga"
                    value={totalPriceValue(line)}
                    onChange={(v) => onChangeLine(index, { qty: "1", uom: "LS", unit_price: v })}
                    InputProps={{ readOnly: hasDetails, startAdornment: <Typography color="text.secondary" mr={1}>Rp</Typography> }}
                    helperText={hasDetails ? `Jumlah ${line.details.length} baris rincian` : undefined}
                  />
                </Grid>
              ) : (
              <>
              <Grid item xs={6} sm={3} md={2}>
                <NumberField
                  fullWidth
                  required
                  size="small"
                  label="Qty"
                  decimals={4}
                  disabled={hasDetails}
                  value={line.qty}
                  onChange={(v) => onChangeLine(index, { qty: v })}
                />
              </Grid>
              <Grid item xs={6} sm={3} md={2}>
                <TextField select fullWidth size="small" label="Satuan" disabled={hasDetails} value={line.uom || ""} onChange={(e) => onChangeLine(index, { uom: e.target.value })}>
                  {options.uoms.map((u) => (
                    <MenuItem key={u} value={u}>
                      {u}
                    </MenuItem>
                  ))}
                </TextField>
              </Grid>
              <Grid item xs={12} sm={6} md={4}>
                <NumberField
                  fullWidth
                  required
                  size="small"
                  label={`Harga Satuan${line.uom ? ` / ${line.uom}` : ""}`}
                  disabled={hasDetails}
                  value={line.unit_price}
                  onChange={(v) => onChangeLine(index, { unit_price: v })}
                  InputProps={{ startAdornment: <Typography color="text.secondary" mr={1}>Rp</Typography> }}
                />
              </Grid>
              </>
              )}
              {/* <Grid item xs={12} md={4}>
                <Box sx={{ textAlign: { md: "right" }, pt: { md: 0.25 } }}>
                  <Typography variant="caption" color="text.secondary" display="block">
                    Jumlah (DPP)
                  </Typography>
                  <Typography variant="subtitle1" fontWeight={700} data-testid="invoice-line-total">
                    Rp {money(base)}
                  </Typography>
                  {pph ? (
                    <Typography variant="caption" color="text.secondary">
                      {PPH_LABELS[previewLine.pph_type] || previewLine.pph_type} {money(pph)}
                    </Typography>
                  ) : null}
                </Box>
              </Grid> */}
              {line.service_code === "KONSTRUKSI" ? (
                <Grid item xs={12} sm={6}>
                  <TextField
                    select
                    fullWidth
                    required
                    size="small"
                    label="Kualifikasi SBU"
                    value={line.sbu_qualification}
                    onChange={(e) => onChangeLine(index, { sbu_qualification: e.target.value })}
                  >
                    {options.sbu_qualifications.map((s) => (
                      <MenuItem key={s.code} value={s.code}>
                        {s.name}
                      </MenuItem>
                    ))}
                  </TextField>
                </Grid>
              ) : null}
              {service?.is_reimbursement ? (
                <Grid item xs={12}>
                  <Alert severity="info" sx={{ py: 0 }}>
                    PPh 0% hanya bila invoice pihak ketiga dan bukti bayar diunggah saat Draft (di halaman detail). Tanpa keduanya, PPh dikenakan 2%.
                  </Alert>
                </Grid>
              ) : null}
              <Grid item xs={12}>
                <LineDetails
                  lineNo={no}
                  columns={item?.detail_columns}
                  itemName={item?.name || ""}
                  itemCode={item?.code || ""}
                  details={line.details || []}
                  onChange={(details) => onChangeLine(index, detailsPatch(details))}
                />
              </Grid>
              {errors.length ? (
                <Grid item xs={12}>
                  {errors.map((message) => (
                    <Typography key={message} variant="caption" color="error" display="block">
                      • {message}
                    </Typography>
                  ))}
                </Grid>
              ) : null}
            </Grid>
          </Box>
        );
      })}

      <Stack direction="row" justifyContent="space-between" alignItems="center" flexWrap="wrap" useFlexGap spacing={1}>
        <Button variant="outlined" size="small" startIcon={<Add size={18} />} onClick={onAdd} disabled={lines.length >= 200}>
          Tambah baris
        </Button>
        <Typography variant="subtitle2">
          Total DPP {lines.length} baris: <b>Rp {money(total)}</b>
        </Typography>
      </Stack>
    </Stack>
  );
}
