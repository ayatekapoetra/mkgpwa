import { Fragment } from "react";
import { Box, Link as MuiLink } from "@mui/material";

/** Teks tombol/menu seperti yang tertulis di layar. */
export function Ui({ children }) {
  return (
    <Box component="span" sx={{ px: 0.6, py: 0.1, borderRadius: 0.75, border: 1, borderColor: "divider", bgcolor: "action.hover", fontWeight: 600, fontSize: "0.92em", whiteSpace: "nowrap" }}>
      {children}
    </Box>
  );
}

const TOKEN = /(\[\[[^\]]+\]\]|\*\*[^*]+\*\*|\[[^\]]+\]\(doc:[a-z0-9-]*(?:#[a-z0-9-]+)?\))/g;

/**
 * Penanda di dalam teks biasa. Berlaku di data (FORMS, ERRORS, FAQ) dan di semua komponen teks (P, Bullets, DocTable, Steps, Callout):
 * [[Simpan]] = tombol atau menu di layar, **tebal**, [teks](doc:fuel-stok#kartu) = tautan ke panduan lain.
 */
export function rich(value) {
  if (typeof value !== "string") return value;
  return value.split(TOKEN).map((part, i) => {
    if (part.startsWith("[[")) return <Ui key={i}>{part.slice(2, -2)}</Ui>;
    if (part.startsWith("**")) return <b key={i}>{part.slice(2, -2)}</b>;
    const link = /^\[([^\]]+)\]\(doc:([a-z0-9-]*)(#[a-z0-9-]+)?\)$/.exec(part);
    if (link) return <MuiLink key={i} href={`${link[2] ? `/dokumentasi/${link[2]}` : ""}${link[3] || ""}`}>{link[1]}</MuiLink>;
    return <Fragment key={i}>{part}</Fragment>;
  });
}
