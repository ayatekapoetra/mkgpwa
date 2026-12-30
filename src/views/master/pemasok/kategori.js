"use client";

import PropTypes from "prop-types";
import { Box, Chip, MenuItem, Stack, TextField, Typography } from "@mui/material";

/**
 * Kategori pemasok (mas_pemasoks.kategori). Menentukan akun hutang faktur PO di mkgkeu untuk MKG & MTK
 * (sumber kebenaran: mkgkeu supplier-ap-account.ts; tabel ini hanya untuk tampilan).
 */
export const PEMASOK_KATEGORI = [
  { key: "SPAREPART", label: "Sparepart", color: "primary", akun: { kode: "21002", nama: "Utang Sparepart" } },
  { key: "PERLENGKAPAN", label: "Perlengkapan", color: "secondary", akun: { kode: "21001", nama: "Utang Usaha" } },
  { key: "FUEL", label: "Fuel", color: "warning", akun: { kode: "21003", nama: "Utang Solar" } },
  { key: "KONSUMSI", label: "Konsumsi", color: "success", akun: { kode: "21004", nama: "Utang Konsumsi" } },
  { key: "LAINNYA", label: "Lainnya", color: "default", akun: { kode: "21001", nama: "Utang Usaha" } },
];

export const DEFAULT_KATEGORI = "SPAREPART";

/** Info kategori (label, warna, akun hutang); null bila kosong/tidak dikenal. */
export function kategoriInfo(key) {
  const k = String(key || "").trim().toUpperCase();
  return PEMASOK_KATEGORI.find((x) => x.key === k) || null;
}

export function KategoriChip({ value, size = "small" }) {
  const info = kategoriInfo(value);
  if (!info) return <Typography variant="caption" color="text.secondary">-</Typography>;
  return <Chip size={size} variant="outlined" color={info.color} label={info.label} />;
}

KategoriChip.propTypes = { value: PropTypes.string, size: PropTypes.string };

/** Pesan sesudah pemasok otomatis terdaftar sebagai supplier BBM (be: FuelSupplierLink). */
export const PESAN_SUPPLIER_BBM =
  "Pemasok tersimpan dan terdaftar sebagai supplier BBM. Periksa tempo dan elemen harganya (standar: PPN + PBBKB) di Fuel Management › Master › Supplier.";

/** Pesan error dari be ({ diagnostic: { message } }) atau error jaringan. */
export const pesanError = (err, fallback) => err?.diagnostic?.message || err?.message || fallback;

/**
 * Pilihan kategori untuk form Formik; tiap opsi menampilkan akun hutangnya.
 * supplierBbm = pemasok ini supplier BBM aktif → kategori dikunci di Fuel (be juga menolak).
 * jadiBbm     = menyimpan pilihan ini membuat/mengaktifkan supplier BBM → tampilkan pemberitahuan.
 */
export function KategoriField({ value, onChange, name = "kategori", error, disabled, supplierBbm = false, jadiBbm = false }) {
  const info = kategoriInfo(value);
  const akun = info ? `Akun hutang (MKG & MTK): ${info.akun.kode} ${info.akun.nama}` : " ";
  let bantuan = akun;
  if (supplierBbm) bantuan = `${akun}. Terkunci: supplier BBM aktif. Nonaktifkan dulu di Fuel Management › Master › Supplier untuk mengganti kategori.`;
  else if (jadiBbm) bantuan = `${akun}. Otomatis terdaftar sebagai supplier BBM di Fuel Management.`;
  return (
    <TextField
      select
      fullWidth
      name={name}
      label="Kategori Pemasok"
      value={info ? info.key : DEFAULT_KATEGORI}
      onChange={onChange}
      disabled={disabled || supplierBbm}
      error={Boolean(error)}
      helperText={error || bantuan}
      SelectProps={{ renderValue: (v) => kategoriInfo(v)?.label || v }}
    >
      {PEMASOK_KATEGORI.map((k) => (
        <MenuItem key={k.key} value={k.key}>
          <Stack direction="row" spacing={1.5} alignItems="center" sx={{ width: "100%" }}>
            <Box sx={{ flex: 1 }}>
              <Typography variant="body2" fontWeight={600}>{k.label}</Typography>
              <Typography variant="caption" color="text.secondary">Akun hutang {k.akun.kode} {k.akun.nama}</Typography>
            </Box>
            {k.key === DEFAULT_KATEGORI ? <Chip size="small" label="default" /> : null}
          </Stack>
        </MenuItem>
      ))}
    </TextField>
  );
}

KategoriField.propTypes = {
  value: PropTypes.string,
  onChange: PropTypes.func.isRequired,
  name: PropTypes.string,
  error: PropTypes.string,
  disabled: PropTypes.bool,
  supplierBbm: PropTypes.bool,
  jadiBbm: PropTypes.bool,
};
