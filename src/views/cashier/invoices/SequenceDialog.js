"use client";

import { useEffect, useState } from "react";
import { Alert, Button, CircularProgress, Dialog, DialogActions, DialogContent, DialogTitle, MenuItem, Stack, TextField, Typography } from "@mui/material";
import moment from "moment";

import { updateSequence, useInvoiceOptions, useInvoiceSequence } from "api/ar-invoices";
import { openNotification } from "api/notification";

import { notifyError, notifySuccess } from "./utils";

/**
 * Atur nomor urut terakhir per entitas & tahun — dipakai bila sebagian invoice tahun berjalan
 * sudah terbit di luar sistem (Excel), agar nomor dari sistem melanjutkan, bukan mengulang.
 */
export default function SequenceDialog({ open, onClose }) {
  const { options } = useInvoiceOptions(open);
  const [bisnisId, setBisnisId] = useState("");
  const [year, setYear] = useState(moment().year());
  const [lastSeq, setLastSeq] = useState("");
  const [saving, setSaving] = useState(false);
  const { sequence, loading, refresh } = useInvoiceSequence({ bisnis_id: bisnisId, year }, open);

  useEffect(() => {
    if (open && !bisnisId && options.entities.length) setBisnisId(options.entities[0].id);
  }, [open, bisnisId, options.entities]);

  useEffect(() => {
    if (sequence) setLastSeq(String(Math.max(sequence.last_seq, sequence.used_max)));
  }, [sequence]);

  const yy = String(year).slice(2);
  const next = Number(lastSeq || 0) + 1;

  const save = async () => {
    setSaving(true);
    try {
      await updateSequence({ bisnis_id: bisnisId, year, last_seq: Number(lastSeq) });
      await refresh();
      notifySuccess(openNotification, "Nomor urut invoice disimpan");
      onClose();
    } catch (error) {
      notifyError(openNotification, error);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onClose={saving ? undefined : onClose} fullWidth maxWidth="sm">
      <DialogTitle>Pengaturan Nomor Invoice</DialogTitle>
      <DialogContent>
        <Stack spacing={2} pt={1}>
          <Alert severity="info">
            Nomor final dibuat saat invoice disetujui dengan pola <b>Invc.{yy}-001/MTKR-AREA/I/{year}</b> (CV Makkuraga Tama: <b>…/MT-AREA/…</b>), berurutan per entitas per tahun.
            Isi nomor urut terakhir yang sudah terbit di luar sistem agar nomor berikutnya tidak bentrok.
          </Alert>
          <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
            <TextField select fullWidth label="Entitas" value={bisnisId} onChange={(e) => setBisnisId(e.target.value)}>
              {options.entities.map((e) => (
                <MenuItem key={e.id} value={e.id}>
                  {e.initial} — {e.name}
                </MenuItem>
              ))}
            </TextField>
            <TextField
              label="Tahun"
              type="number"
              value={year}
              onChange={(e) => setYear(Number(e.target.value) || moment().year())}
              sx={{ width: { sm: 140 } }}
              inputProps={{ min: 2020, max: 2100 }}
            />
          </Stack>
          {loading ? (
            <CircularProgress size={24} />
          ) : sequence ? (
            <>
              <TextField
                label="Nomor urut terakhir"
                type="number"
                value={lastSeq}
                onChange={(e) => setLastSeq(e.target.value.replace(/\D/g, ""))}
                inputProps={{ min: sequence.used_max }}
                helperText={`Terpakai di sistem: ${sequence.used_max || 0}. Tidak boleh lebih kecil dari angka ini.`}
              />
              <Typography variant="body2">
                Nomor berikutnya: <b>Invc.{yy}-{String(next).padStart(3, "0")}/…/{year}</b>
              </Typography>
            </>
          ) : null}
        </Stack>
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2 }}>
        <Button color="secondary" onClick={onClose} disabled={saving}>
          Tutup
        </Button>
        <Button variant="contained" onClick={save} disabled={saving || !bisnisId || lastSeq === "" || (sequence && Number(lastSeq) < sequence.used_max)}>
          Simpan
        </Button>
      </DialogActions>
    </Dialog>
  );
}
