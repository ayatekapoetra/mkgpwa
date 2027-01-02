"use client";

import { useId } from "react";
import { Box, Typography } from "@mui/material";

/** Bingkai bersama untuk semua gambar panduan: judul, SVG yang bisa digeser di layar sempit, lalu keterangan. */
export default function SvgFigure({ title, desc, note, width, height, legend, svgSx, children }) {
  const uid = useId().replace(/:/g, "");
  const minWidth = Math.min(width, Math.max(320, width * 0.87));
  return (
    <Box component="figure" sx={{ m: 0, mb: 3 }}>
      <Typography variant="subtitle1" component="figcaption" sx={{ mb: 1 }}>{title}</Typography>
      <Box sx={{ border: 1, borderColor: "divider", borderRadius: 1.5, bgcolor: "background.default", overflowX: "auto", "@media print": { overflow: "visible" } }} tabIndex={0} role="group" aria-label={`${title}, bisa digeser ke samping`}>
        <Box component="svg" role="img" aria-labelledby={`${uid}-t ${uid}-d`} viewBox={`0 0 ${width} ${height}`}
          sx={{ display: "block", width: "100%", maxWidth: width, minWidth, mx: "auto", fontFamily: "inherit", "@media print": { minWidth: 0 }, ...svgSx }}>
          <title id={`${uid}-t`}>{title}</title>
          <desc id={`${uid}-d`}>{desc}</desc>
          {children}
        </Box>
      </Box>
      {minWidth > 360 ? <Typography variant="caption" color="text.secondary" aria-hidden sx={{ display: { xs: "block", sm: "none" }, mt: 0.75, "@media print": { display: "none" } }}>Geser gambar ke samping untuk melihat seluruhnya.</Typography> : null}
      {legend}
      {note ? <Typography variant="body2" color="text.secondary" sx={{ mt: 1, maxWidth: 760 }}>{note}</Typography> : null}
    </Box>
  );
}
