'use client';

import { useState } from 'react';
import { Alert, Box, Button, Dialog, DialogActions, DialogContent, DialogTitle, Stack, Table, TableBody, TableCell, TableHead, TableRow, Typography } from '@mui/material';

import { getAssetErrorMessage, isVersionConflict, runPurchaseAction } from 'api/asset-purchases';
import { openNotification } from 'api/notification';
import { assetGroupLabel, humanize, money, unitAssetGroup, unitNeedsGroup } from './presentation';

/** Sama dengan AssetPurchasePolicy.IDENTITY_REQUIRED_ASSET_TYPES (backend). */
const IDENTITY_REQUIRED_TYPES = ['VEHICLE', 'HEAVY_EQUIPMENT'];

/** Pemeriksaan & ringkasan sebelum Siap Kapitalisasi (sama dengan guard backend). */
export function capitalizationCheck(purchase) {
  const items = (purchase.items || []).filter((row) => row.status !== 'CANCELLED' && !row.deleted_at);
  const units = (purchase.units || []).filter((row) => !row.deleted_at && row.status !== 'CANCELLED');
  const ordered = items.reduce((sum, row) => sum + Number(row.quantity || 0), 0);
  const itemOf = (unit) => items.find((row) => Number(row.id) === Number(unit.purchase_item_id)) || {};
  const typeOf = (unit) => itemOf(unit).asset_type || purchase.asset_type;
  const groupOf = (unit) => unitAssetGroup(unit, itemOf(unit), purchase);
  const ungrouped = units.filter((unit) => unitNeedsGroup(unit, itemOf(unit), purchase) && !groupOf(unit));
  const missing = units.filter((unit) => IDENTITY_REQUIRED_TYPES.includes(typeOf(unit)) && !String(unit.chassis_number || '').trim() && !String(unit.serial_number || '').trim());
  const blockers = [];
  if (purchase.status !== 'ACCEPTED') blockers.push(`Pengajuan harus berstatus Diterima (semua barang lengkap). Status saat ini: ${humanize(purchase.status)}.`);
  if (units.length !== ordered) blockers.push(`Jumlah unit (${units.length}) belum sama dengan jumlah dipesan (${ordered}).`);
  if (missing.length) blockers.push(`${missing.length} unit kendaraan/alat berat belum diisi no. rangka atau serial (tab Unit Aset).`);
  if (ungrouped.length) blockers.push(`${ungrouped.length} unit belum punya kelompok aset (tab Unit Aset).`);
  const total = units.reduce((sum, row) => sum + Number(row.acquisition_cost_candidate || 0), 0);
  return { units, ordered, missing, ungrouped, blockers, total, typeOf, groupOf };
}

/**
 * Dialog "Siap Kapitalisasi": pratinjau unit & nilai yang dikirim ke akuntansi (mkgkeu), lalu
 * POST /asset-purchases/:id/capitalization-ready. Kartu aset dibuat mkgkeu; status unit kembali otomatis.
 */
export default function CapitalizationDialog({ open, onClose, purchase, onDone }) {
  const [saving, setSaving] = useState(false);
  const { units, blockers, total, typeOf, groupOf, missing, ungrouped } = capitalizationCheck(purchase);

  const submit = async () => {
    setSaving(true);
    try {
      await runPurchaseAction(purchase.id, 'capitalization-ready', {}, purchase.version);
      openNotification({ open: true, title: 'success', message: `${units.length} unit dikirim ke akuntansi untuk dibuatkan kartu aset tetap.`, alert: { color: 'success' } });
      onClose();
      await onDone?.();
    } catch (error) {
      if (isVersionConflict(error)) {
        await onDone?.();
        openNotification({ open: true, title: 'Perhatian', message: 'Data pengajuan diperbarui sesi lain; dimuat ulang — silakan ulangi.', alert: { color: 'warning' } });
        return;
      }
      openNotification({ open: true, title: 'error', message: getAssetErrorMessage(error, 'Siap kapitalisasi gagal'), alert: { color: 'error' } });
    } finally {
      setSaving(false);
    }
  };

  return <Dialog open={open} onClose={saving ? undefined : onClose} fullWidth maxWidth="md">
    <DialogTitle>Siap Kapitalisasi — {purchase.document_number}</DialogTitle>
    <DialogContent>
      <Stack spacing={2}>
        <Typography variant="body2" color="text.secondary">
          Unit di bawah dikirim ke akuntansi (mkgkeu). Setiap unit dibuatkan <b>kartu aset tetap</b> beserta jadwal penyusutan bulanan di menu <b>Aktiva Tetap</b>, pada buku PT bisnis pemohon. Akun & umur manfaat mengikuti <b>kelompok aset</b> (unit milik leasing → kelompok SGU). Setelah kartu dibuat, unit otomatis berstatus <b>Terkapitalisasi</b> dan pengajuan <b>Selesai</b>.
        </Typography>
        {blockers.map((text) => <Alert key={text} severity="warning">{text}</Alert>)}
        <Box sx={{ overflowX: 'auto', maxHeight: 360 }}>
          <Table size="small" stickyHeader sx={{ '& th, & td': { whiteSpace: 'nowrap', px: 1 } }}>
            <TableHead><TableRow><TableCell>Unit</TableCell><TableCell>Jenis</TableCell><TableCell>Kelompok aset</TableCell><TableCell>Identitas</TableCell><TableCell align="right">Harga perolehan</TableCell></TableRow></TableHead>
            <TableBody>
              {units.map((unit) => <TableRow key={unit.id} sx={missing.includes(unit) || ungrouped.includes(unit) ? { bgcolor: 'warning.lighter' } : undefined}>
                <TableCell>{unit.asset_name}</TableCell>
                <TableCell>{humanize(typeOf(unit))}</TableCell>
                <TableCell>{groupOf(unit) ? `${assetGroupLabel(groupOf(unit))}${unit.ownership_status === 'FINANCIER_OWNED' ? ' · SGU' : ''}` : '-'}</TableCell>
                <TableCell>{[unit.chassis_number && `Rangka ${unit.chassis_number}`, unit.engine_number && `Mesin ${unit.engine_number}`, unit.registration_number, unit.serial_number && `SN ${unit.serial_number}`].filter(Boolean).join(' · ') || '-'}</TableCell>
                <TableCell align="right">{money(unit.acquisition_cost_candidate)}</TableCell>
              </TableRow>)}
              <TableRow><TableCell colSpan={4}><Typography fontWeight={700}>{units.length} unit</Typography></TableCell><TableCell align="right"><Typography fontWeight={700}>{money(total)}</Typography></TableCell></TableRow>
            </TableBody>
          </Table>
        </Box>
        <Alert severity="info">Setelah dikirim, data unit <b>terkunci</b>. Periksa harga perolehan & identitas lebih dulu. Catatan: jurnal kapitalisasi (pemindahan Uang Muka Aset ke akun aset tetap) dan jurnal penyusutan bulanan dibangun pada tahap berikutnya.</Alert>
      </Stack>
    </DialogContent>
    <DialogActions>
      <Button onClick={onClose} disabled={saving}>Batal</Button>
      <Button variant="contained" disabled={saving || blockers.length > 0} onClick={submit}>{saving ? 'Mengirim...' : `Kirim ${units.length} unit ke akuntansi`}</Button>
    </DialogActions>
  </Dialog>;
}
