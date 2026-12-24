"use client";

import { useState } from "react";
import { alpha, useTheme } from "@mui/material/styles";
import { Box, InputBase, Tooltip, Typography } from "@mui/material";
import { Edit2 } from "iconsax-react";

import { formatNumberCell, normalizeNumberInput } from "./utils";

/**
 * Sel angka yang bisa diedit di tempat (gaya spreadsheet): tampil sebagai teks rata kanan, ikon pensil saat hover,
 * bingkai saat fokus. Enter / ↓ pindah ke sel kolom yang sama di baris berikutnya, ↑ ke baris sebelumnya.
 * `column` + `row` dipakai sebagai alamat sel untuk navigasi keyboard.
 */
export default function EditableCell({ value, onChange, disabled, error, hint, highlight, column, row, decimals = 3, ariaLabel }) {
  const theme = useTheme();
  const [focused, setFocused] = useState(false);
  const shown = focused ? value ?? "" : formatNumberCell(value, decimals);

  const move = (event, step) => {
    const table = event.currentTarget.closest("table");
    const next = table?.querySelector(`input[data-cell-col="${column}"][data-cell-row="${row + step}"]:not(:disabled)`);
    if (next) {
      event.preventDefault();
      next.focus();
      next.select();
    }
  };

  const tone = error ? theme.palette.error.main : highlight ? theme.palette.warning.main : theme.palette.primary.main;
  const cell = (
    <Box
      sx={{
        position: "relative",
        borderRadius: 0.75,
        transition: "background-color .12s, box-shadow .12s",
        bgcolor: error ? alpha(theme.palette.error.main, 0.06) : highlight ? alpha(theme.palette.warning.main, 0.12) : "transparent",
        boxShadow: focused ? `inset 0 0 0 2px ${tone}` : error ? `inset 0 0 0 1px ${alpha(theme.palette.error.main, 0.6)}` : "none",
        ...(disabled ? {} : {
          cursor: "text",
          "&:hover": { bgcolor: focused ? undefined : alpha(theme.palette.primary.main, 0.06) },
          "&:hover .editable-cell-icon": { opacity: focused ? 0 : 0.55 },
        }),
        ...(focused ? { bgcolor: theme.palette.background.paper } : {}),
      }}
    >
      <InputBase
        fullWidth
        value={shown}
        disabled={disabled}
        onFocus={(e) => { setFocused(true); requestAnimationFrame(() => e.target.select()); }}
        onBlur={(e) => { setFocused(false); const clean = normalizeNumberInput(e.target.value); if (clean !== value) onChange(clean); }}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === "ArrowDown") move(e, 1);
          else if (e.key === "ArrowUp") move(e, -1);
          else if (e.key === "Escape") e.currentTarget.blur();
        }}
        inputProps={{
          inputMode: "decimal",
          "aria-label": ariaLabel,
          "data-cell-col": column,
          "data-cell-row": row,
          style: { textAlign: "right", padding: "6px 22px 6px 8px", fontVariantNumeric: "tabular-nums", fontWeight: highlight && !focused ? 600 : 400 },
        }}
        sx={{ fontSize: "0.875rem", "& .Mui-disabled": { WebkitTextFillColor: theme.palette.text.disabled } }}
      />
      {!disabled ? (
        <Box className="editable-cell-icon" sx={{ position: "absolute", right: 6, top: "50%", transform: "translateY(-50%)", opacity: 0, transition: "opacity .12s", pointerEvents: "none", display: "flex" }}>
          <Edit2 size={12} />
        </Box>
      ) : null}
      {hint && !error ? (
        <Typography variant="caption" color="text.secondary" sx={{ display: "block", textAlign: "right", pr: 1, mt: -0.5, fontSize: "0.68rem" }}>{hint}</Typography>
      ) : null}
    </Box>
  );
  return error ? <Tooltip title={error} placement="top" arrow>{cell}</Tooltip> : cell;
}
