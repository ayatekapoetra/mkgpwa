"use client";

import { useEffect, useState } from "react";
import { Alert, Box, Button, CircularProgress, Dialog, DialogActions, DialogContent, DialogTitle, Divider, Grid, Stack, TextField, ToggleButton, ToggleButtonGroup, Typography, useMediaQuery } from "@mui/material";
import { useTheme } from "@mui/material/styles";

import { submitEmployeeLoanMoney, useEmployeeLoanWallets } from "api/pinjaman-karyawan";
import { AmountInput, JournalPreview, ReadinessList, WalletSlot } from "../transfer-bank-kas/form-parts";
import ProofPicker from "../transfer-bank-kas/proof-picker";
import { RecipientAccount } from "./parts";
import { MODES, disbursedDate, emptyMoney, journalPreview, maxRepayment, money, moneyPayload, moneyReadiness, today, unreadable, walletDelta } from "./utils";

const readyTestId = (key) => `pkr-ready-${key}`;

/** Form Cairkan (uang keluar) dan Terima pelunasan (uang masuk). Uang, bukti, jurnal, dan kabar ke HRD tersimpan sekaligus. */
export default function MoneyDialog({ mode, doc, onClose, onDone }) {
  const fullScreen = useMediaQuery(useTheme().breakpoints.down("sm"));
  const [values, setValues] = useState(() => emptyMoney(mode));
  const [proofs, setProofs] = useState([]);
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState([]);
  const { wallets, loading, error: walletError } = useEmployeeLoanWallets(doc.company_code);

  // Isian diubah → pesan penolakan sebelumnya tidak berlaku lagi.
  useEffect(() => setErrors([]), [values, proofs]);

  const config = MODES[mode];
  const paying = mode === "cairkan";
  const bank = values.wallet_type === "BANK";
  const set = (field, value) => setValues((prev) => ({ ...prev, [field]: value }));
  const fieldError = (field) => errors.find((e) => e.field === field)?.message;
  const rows = wallets.filter((w) => w.type === values.wallet_type);
  const wallet = rows.find((w) => String(w.id) === values.wallet_id) || null;
  const delta = walletDelta(mode, values, doc);
  const maks = maxRepayment(doc);
  const held = Number(doc.hris?.data?.tertahan) || 0;
  const checklist = moneyReadiness({ mode, values, doc, wallet, proofCount: proofs.length });
  const open = checklist.filter((c) => ["todo", "error"].includes(c.state)).length;
  const general = errors.filter((e) => !["wallet_id", "tanggal", "nilai", "biaya_admin", "referensi"].includes(e.field));

  const submit = async () => {
    setSaving(true);
    setErrors([]);
    try {
      const result = await submitEmployeeLoanMoney(doc.id, mode, moneyPayload(mode, values, doc), proofs);
      await onDone(result, config.success);
    } catch (err) {
      setErrors(err.errors?.length ? err.errors : [{ message: err.message }]);
      setSaving(false);
    }
  };

  return (
    <Dialog open onClose={() => !saving && onClose()} fullWidth maxWidth="md" fullScreen={fullScreen}>
      <DialogTitle>{config.title} · {doc.nomor}</DialogTitle>
      <DialogContent dividers>
        <Grid container spacing={3}>
          <Grid item xs={12} md={7}>
            <Stack spacing={2.5}>
              {paying ? (
                <Box sx={{ border: "1px solid", borderColor: "divider", borderRadius: 1.5, p: 1.75 }}>
                  <Typography variant="caption" color="text.secondary">Diserahkan kepada {doc.karyawan?.nama}</Typography>
                  <Typography variant="h4" sx={{ fontVariantNumeric: "tabular-nums", mb: 1 }}>Rp {money(doc.nilai)}</Typography>
                  <RecipientAccount rekening={doc.rekening} />
                </Box>
              ) : (
                <Box>
                  <AmountInput label="Nilai yang diterima *" value={values.nilai} onChange={(v) => set("nilai", v)} showTerbilang testId="pkr-nilai"
                    error={fieldError("nilai") || (unreadable(values.nilai) ? "Nilai tidak terbaca" : undefined)} helper={maks === null ? undefined : `Paling besar Rp ${money(maks)}${held > 0 ? `, karena Rp ${money(held)} sudah dipotong di slip gaji yang belum dibayar` : ""}`} />
                  {maks > 0 ? <Button size="small" sx={{ mt: 0.5 }} onClick={() => set("nilai", String(maks))} data-testid="pkr-full">Isi Rp {money(maks)}</Button> : null}
                </Box>
              )}

              <Box>
                <ToggleButtonGroup exclusive size="small" value={values.wallet_type} onChange={(_, v) => v && setValues((prev) => ({ ...prev, wallet_type: v, wallet_id: "" }))} aria-label="Jenis kas atau bank" sx={{ mb: 1.25 }}>
                  <ToggleButton value="BANK" data-testid="pkr-type-BANK">Transfer bank</ToggleButton>
                  <ToggleButton value="KAS" data-testid="pkr-type-KAS">Kas tunai</ToggleButton>
                </ToggleButtonGroup>
                {walletError ? <Alert severity="error">Daftar kas dan bank gagal dimuat. {walletError.message}</Alert> : loading ? <Box py={2} textAlign="center"><CircularProgress size={22} /></Box> : (
                  <WalletSlot side={config.side} type={values.wallet_type} label={`${config.walletLabel[values.wallet_type]} ${doc.company_code}`} rows={rows} value={wallet} takenId="" onChange={(v) => set("wallet_id", v)} error={fieldError("wallet_id")} delta={delta} testId="pkr-wallet" />
                )}
              </Box>

              {/* Dibungkus Box: jarak Stack menghapus margin negatif Grid sehingga isiannya bergeser keluar. */}
              <Box>
                <Grid container spacing={2}>
                  <Grid item xs={12} sm={6}>
                    <TextField fullWidth size="small" type="date" label={config.dateLabel} InputLabelProps={{ shrink: true }} value={values.tanggal} onChange={(e) => set("tanggal", e.target.value)} error={Boolean(fieldError("tanggal"))} helperText={fieldError("tanggal")}
                      inputProps={{ max: today(), min: (!paying && disbursedDate(doc)) || undefined, "data-testid": "pkr-tanggal" }} />
                  </Grid>
                  <Grid item xs={12} sm={6}>
                    <TextField fullWidth size="small" label={bank ? "No. referensi bank *" : "No. kuitansi"} value={values.referensi} onChange={(e) => set("referensi", e.target.value)} error={Boolean(fieldError("referensi"))} helperText={fieldError("referensi") || (bank ? "Dari bukti transfer" : "Opsional")} inputProps={{ maxLength: 100, "data-testid": "pkr-referensi" }} />
                  </Grid>
                  {paying && bank ? (
                    <Grid item xs={12} sm={6}>
                      <AmountInput size="small" label="Biaya admin bank" value={values.biaya_admin} onChange={(v) => set("biaya_admin", v)} error={fieldError("biaya_admin") || (unreadable(values.biaya_admin) ? "Nilai tidak terbaca" : undefined)} helper="Menjadi beban perusahaan, tidak menambah utang karyawan" testId="pkr-fee" />
                    </Grid>
                  ) : null}
                </Grid>
              </Box>

              <ProofPicker files={proofs} onChange={setProofs} disabled={saving} testIdPrefix="pkr" prompt={config.proof} />
            </Stack>
          </Grid>

          <Grid item xs={12} md={5}>
            <Stack spacing={2} divider={<Divider />}>
              <Box>
                <Typography variant="subtitle2" mb={1.25}>Yang perlu dilengkapi</Typography>
                <ReadinessList items={checklist} testIdFor={readyTestId} />
              </Box>
              <Box>
                <Typography variant="subtitle2" mb={1}>Perkiraan jurnal mkgkeu</Typography>
                <JournalPreview journals={journalPreview(mode, values, doc, wallet)} emptyText="Tampil setelah nilai diisi." />
              </Box>
              <Typography variant="caption" color="text.secondary">
                {paying ? "Setelah disimpan, saldo kasir berkurang, jurnal terbentuk, dan cicilan karyawan mulai berjalan di hrisapp." : "Setelah disimpan, saldo kasir bertambah, jurnal terbentuk, dan sisa kasbon berkurang. Potongan gaji bulan berikutnya ikut menyesuaikan."}
              </Typography>
            </Stack>
          </Grid>
        </Grid>
        {general.map((e) => <Alert key={e.message} severity="error" sx={{ mt: 2 }} data-testid="pkr-error">{e.message}</Alert>)}
      </DialogContent>
      <DialogActions sx={{ px: 3, py: 2 }}>
        <Button onClick={onClose} disabled={saving}>Tutup</Button>
        <Button variant="contained" onClick={submit} disabled={saving || open > 0} data-testid="pkr-save">{saving ? "Menyimpan…" : config.button}</Button>
      </DialogActions>
    </Dialog>
  );
}
