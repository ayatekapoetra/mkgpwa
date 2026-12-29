"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Alert, Box, IconButton, Stack, Typography } from "@mui/material";
import { DocumentText, DocumentUpload, Trash } from "iconsax-react";

/** Sama dengan batas be (TransferKasBankController FILE_OPTS & MAX_ATTACHMENTS). */
export const PROOF_ACCEPT = ".jpg,.jpeg,.png,.pdf";
export const PROOF_MAX_BYTES = 10 * 1024 * 1024;
export const PROOF_MAX_FILES = 10;
const EXT_OK = /\.(jpe?g|png|pdf)$/i;

const sizeText = (b) => (b >= 1024 * 1024 ? `${(b / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(b / 1024))} KB`);
const isImage = (f) => /^image\//.test(f.type) || /\.(jpe?g|png)$/i.test(f.name);

/** Saring file baru: tipe & ukuran sesuai be, tanpa duplikat, maksimal `room` file. */
export function acceptProofFiles(current, incoming, room = PROOF_MAX_FILES) {
  const errors = [];
  const out = [...current];
  for (const f of Array.from(incoming || [])) {
    if (!EXT_OK.test(f.name)) { errors.push(`${f.name}: hanya JPG, PNG, atau PDF`); continue; }
    if (f.size > PROOF_MAX_BYTES) { errors.push(`${f.name}: lebih dari 10 MB (${sizeText(f.size)})`); continue; }
    if (out.some((x) => x.name === f.name && x.size === f.size && x.lastModified === f.lastModified)) continue;
    if (out.length >= room) { errors.push(`Maksimal ${room} lampiran`); break; }
    out.push(f);
  }
  return { files: out, errors };
}

/** KBT-001 — pilih bukti transfer / slip setoran sebelum draf disimpan (diunggah setelah draf dibuat). */
export default function ProofPicker({ files, onChange, disabled, room = PROOF_MAX_FILES, prompt = "Klik atau seret bukti transfer / slip setoran ke sini", testIdPrefix = "trf" }) {
  const inputRef = useRef(null);
  const [drag, setDrag] = useState(false);
  const [errors, setErrors] = useState([]);
  const previews = useMemo(() => files.map((f) => (isImage(f) ? URL.createObjectURL(f) : null)), [files]);
  useEffect(() => () => previews.forEach((u) => u && URL.revokeObjectURL(u)), [previews]);

  const add = (incoming) => {
    const res = acceptProofFiles(files, incoming, room);
    setErrors(res.errors);
    if (res.files.length !== files.length) onChange(res.files);
  };

  return (
    <Stack spacing={1}>
      <Box
        role="button"
        tabIndex={disabled ? -1 : 0}
        data-testid={`${testIdPrefix}-proof-drop`}
        onClick={() => !disabled && inputRef.current?.click()}
        onKeyDown={(e) => { if (!disabled && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); inputRef.current?.click(); } }}
        onDragOver={(e) => { e.preventDefault(); if (!disabled) setDrag(true); }}
        onDragLeave={() => setDrag(false)}
        onDrop={(e) => { e.preventDefault(); setDrag(false); if (!disabled) add(e.dataTransfer.files); }}
        sx={{
          border: "1.5px dashed",
          borderColor: drag ? "primary.main" : "divider",
          bgcolor: drag ? "primary.lighter" : "action.hover",
          borderRadius: 1.5,
          p: 2.5,
          textAlign: "center",
          cursor: disabled ? "not-allowed" : "pointer",
          opacity: disabled ? 0.6 : 1,
          outline: "none",
          "&:focus-visible": { borderColor: "primary.main" }
        }}
      >
        <input ref={inputRef} type="file" hidden multiple accept={PROOF_ACCEPT} data-testid={`${testIdPrefix}-proof-input`}
          onChange={(e) => { add(e.target.files); e.target.value = ""; }} />
        <Stack alignItems="center" spacing={0.5}>
          <DocumentUpload size={28} />
          <Typography variant="body2" fontWeight={600}>{prompt}</Typography>
          <Typography variant="caption" color="text.secondary">JPG, PNG, atau PDF · maks. 10 MB per file · maks. {room} file</Typography>
        </Stack>
      </Box>

      {errors.map((m) => <Alert key={m} severity="warning" onClose={() => setErrors((x) => x.filter((y) => y !== m))}>{m}</Alert>)}

      {files.length ? (
        <Box sx={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(130px, 1fr))", gap: 1.5 }} data-testid={`${testIdPrefix}-proof-list`}>
          {files.map((f, i) => (
            <Stack key={`${f.name}-${f.size}-${f.lastModified}`} spacing={0.5}>
              <Box sx={{ position: "relative", aspectRatio: "1 / 1", border: "1px solid", borderColor: "divider", borderRadius: 1, overflow: "hidden", bgcolor: "action.hover" }}>
                {previews[i] ? (
                  <Box component="img" src={previews[i]} alt={f.name} sx={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }} />
                ) : (
                  <Stack alignItems="center" justifyContent="center" spacing={0.5} sx={{ height: "100%", color: "text.secondary" }}>
                    <DocumentText size={32} />
                    <Typography variant="caption" fontWeight={600}>PDF</Typography>
                  </Stack>
                )}
                <IconButton size="small" color="error" disabled={disabled} aria-label={`Hapus ${f.name}`}
                  onClick={() => onChange(files.filter((_, j) => j !== i))}
                  sx={{ position: "absolute", top: 4, right: 4, bgcolor: "background.paper", boxShadow: 1, "&:hover": { bgcolor: "background.paper" } }}>
                  <Trash size={16} />
                </IconButton>
              </Box>
              <Typography variant="caption" noWrap title={f.name}>{f.name}</Typography>
              <Typography variant="caption" color="text.secondary" sx={{ mt: "0 !important" }}>{sizeText(f.size)}</Typography>
            </Stack>
          ))}
        </Box>
      ) : null}
    </Stack>
  );
}
