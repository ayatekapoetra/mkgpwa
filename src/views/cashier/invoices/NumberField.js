"use client";

import { TextField } from "@mui/material";

/** Tampilkan angka mentah ("1468018528.5") sebagai format Indonesia ("1.468.018.528,5"). */
export const formatRaw = (raw) => {
  if (raw === null || raw === undefined || raw === "") return "";
  const text = String(raw);
  const negative = text.startsWith("-");
  const [intPart, frac] = text.replace("-", "").split(".");
  const grouped = (intPart || "0").replace(/^0+(?=\d)/, "").replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  return `${negative ? "-" : ""}${grouped}${frac !== undefined ? `,${frac}` : ""}`;
};

/** Ubah ketikan pengguna (titik ribuan, koma desimal) menjadi angka mentah. */
export const parseInput = (text, decimals = 2) => {
  let cleaned = String(text || "").replace(/\./g, "").replace(/,/g, ".").replace(/[^\d.]/g, "");
  const firstDot = cleaned.indexOf(".");
  if (firstDot >= 0) {
    const intPart = cleaned.slice(0, firstDot);
    const frac = cleaned.slice(firstDot + 1).replace(/\./g, "").slice(0, decimals);
    cleaned = decimals > 0 ? `${intPart || "0"}.${frac}` : intPart;
  }
  return cleaned;
};

export default function NumberField({ value, onChange, decimals = 2, ...props }) {
  return (
    <TextField
      {...props}
      value={formatRaw(value)}
      onChange={(event) => onChange(parseInput(event.target.value, decimals))}
      inputProps={{ inputMode: "decimal", ...(props.inputProps || {}) }}
    />
  );
}
