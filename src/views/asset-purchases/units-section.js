'use client';

import { useMemo, useState } from 'react';
import { Alert, Box, Button, Chip, Grid, MenuItem, Paper, Stack, Table, TableBody, TableCell, TableHead, TableRow, TextField, Tooltip, Typography } from '@mui/material';

import { assetEndpoints, assetMutation, getAssetErrorMessage, isVersionConflict } from 'api/asset-purchases';
import { openNotification } from 'api/notification';
import { ASSET_GROUPS, assetGroupOf, humanize, money, unitNeedsGroup } from './presentation';

/** Sama dengan AssetPurchasePolicy (backend). */
const IDENTITY_REQUIRED_TYPES = ['VEHICLE', 'HEAVY_EQUIPMENT'];
const LOCKED_STATUSES = ['READY', 'CAPITALIZED'];
/** Kolom identitas per jenis aset. */
const IDENTITY_FIELDS = {
  VEHICLE: ['chassis_number', 'engine_number', 'registration_number', 'serial_number'],
  HEAVY_EQUIPMENT: ['chassis_number', 'engine_number', 'serial_number', 'registration_number'],
  PROPERTY: ['serial_number'],
  OTHER: ['serial_number']
};
const FIELD_LABELS = {
  chassis_number: 'No. rangka', engine_number: 'No. mesin', registration_number: 'No. polisi', serial_number: 'Serial number / kode',
  manufacture_year: 'Tahun', acquisition_cost_candidate: 'Harga perolehan (Rp)'
};
const CAPITALIZATION = { PENDING: ['Belum', 'default'], READY: ['Siap kapitalisasi', 'info'], CAPITALIZED: ['Terkapitalisasi', 'success'] };

/**
 * Tab Unit Aset: identitas fisik & harga perolehan per unit (PUT /asset-purchases/:id/units, semua atau tidak sama sekali).
 * Unit dibentuk otomatis dari penerimaan; terkunci setelah Siap Kapitalisasi.
 */
export default function UnitsSection({ purchase, permissions, onMutate }) {
  const [edits, setEdits] = useState({});
  const [saving, setSaving] = useState(false);
  const items = useMemo(() => purchase.items || [], [purchase.items]);
  const units = useMemo(() => (purchase.units || []).filter((row) => !row.deleted_at && row.status !== 'CANCELLED')
    .sort((a, b) => Number(a.purchase_item_id) - Number(b.purchase_item_id) || Number(a.unit_sequence) - Number(b.unit_sequence)), [purchase.units]);
  const itemOf = (unit) => items.find((row) => Number(row.id) === Number(unit.purchase_item_id)) || {};
  const typeOf = (unit) => itemOf(unit).asset_type || purchase.asset_type || 'OTHER';
  const receiptOf = (unit) => (purchase.receipts || []).find((row) => Number(row.id) === Number(unit.receipt_id));
  const identityFields = useMemo(() => {
    const types = [...new Set(units.map((u) => (items.find((i) => Number(i.id) === Number(u.purchase_item_id)) || {}).asset_type || purchase.asset_type || 'OTHER'))];
    const order = ['chassis_number', 'engine_number', 'registration_number', 'serial_number'];
    return order.filter((field) => types.some((type) => (IDENTITY_FIELDS[type] || IDENTITY_FIELDS.OTHER).includes(field)));
  }, [units, items, purchase.asset_type]);

  const canEdit = Boolean(permissions?.can_receive);
  const valueOf = (unit, field) => (edits[unit.id] && field in edits[unit.id] ? edits[unit.id][field] : unit[field] ?? '');
  const setValue = (unit, field, value) => setEdits((prev) => ({ ...prev, [unit.id]: { ...(prev[unit.id] || {}), [field]: value } }));
  const locked = (unit) => LOCKED_STATUSES.includes(unit.capitalization_status);
  const missingIdentity = (unit) => IDENTITY_REQUIRED_TYPES.includes(typeOf(unit)) && !String(valueOf(unit, 'chassis_number')).trim() && !String(valueOf(unit, 'serial_number')).trim();
  /** Kelompok turunan kategori item/pengajuan (dipakai bila unit belum memilih). */
  const derivedGroup = (unit) => assetGroupOf(itemOf(unit).category_code || purchase.category_code);
  const groupOf = (unit) => assetGroupOf(valueOf(unit, 'asset_group_code')) || derivedGroup(unit);
  const missingGroup = (unit) => unitNeedsGroup(unit, itemOf(unit), purchase) && !groupOf(unit);

  const changed = units.filter((unit) => edits[unit.id] && Object.entries(edits[unit.id]).some(([field, value]) => String(value ?? '') !== String(unit[field] ?? '')));
  const incomplete = units.filter((unit) => missingIdentity(unit) || missingGroup(unit));
  const totalCost = units.reduce((sum, unit) => sum + Number(valueOf(unit, 'acquisition_cost_candidate') || 0), 0);
  const offer = (purchase.vendor_offers || []).find((row) => !row.deleted_at && (Number(row.is_selected) === 1 || Number(row.id) === Number(purchase.selected_vendor_offer_id)));
  const costBase = offer ? Number(offer.gross_amount || 0) - Number(offer.discount_amount || 0) + Number(offer.other_cost_amount || 0) : null;
  const ordered = items.reduce((sum, row) => sum + Number(row.quantity || 0), 0);
  const invalid = changed.flatMap((unit) => {
    const out = [];
    const year = String(valueOf(unit, 'manufacture_year') || '').trim();
    if (year && !/^(19|20)\d{2}$/.test(year)) out.push(`${unit.asset_name}: tahun tidak valid`);
    const cost = String(valueOf(unit, 'acquisition_cost_candidate') || '').trim();
    if (cost && !/^\d+(\.\d{1,2})?$/.test(cost)) out.push(`${unit.asset_name}: harga perolehan tidak valid`);
    return out;
  });

  const save = async () => {
    setSaving(true);
    try {
      const rows = changed.map((unit) => ({ id: unit.id, version: unit.version, ...Object.fromEntries(Object.entries(edits[unit.id]).filter(([field, value]) => String(value ?? '') !== String(unit[field] ?? ''))) }));
      await assetMutation('put', `${assetEndpoints.purchase(purchase.id)}/units`, { rows });
      openNotification({ open: true, title: 'success', message: `${rows.length} unit tersimpan.`, alert: { color: 'success' } });
      setEdits({});
      await onMutate?.();
    } catch (error) {
      if (isVersionConflict(error)) {
        await onMutate?.();
        openNotification({ open: true, title: 'Perhatian', message: 'Data unit diubah sesi lain; data dimuat ulang — periksa lalu simpan kembali.', alert: { color: 'warning' } });
        return;
      }
      openNotification({ open: true, title: 'error', message: getAssetErrorMessage(error, 'Unit gagal disimpan'), alert: { color: 'error' } });
    } finally {
      setSaving(false);
    }
  };

  const input = (unit, field, props = {}) => <TextField size="small" value={valueOf(unit, field)} disabled={!canEdit || locked(unit) || saving}
    onChange={(e) => setValue(unit, field, e.target.value)} error={field === 'chassis_number' && missingIdentity(unit)} sx={{ minWidth: props.width || 150 }} inputProps={props.inputProps} placeholder={props.placeholder} />;

  return <Stack spacing={2}>
    <Paper variant="outlined" sx={{ p: 2 }}>
      <Grid container spacing={2}>
        <Grid item xs={12} md={7}>
          <Typography variant="subtitle1" fontWeight={700}>Tentang unit aset</Typography>
          <Typography variant="body2" color="text.secondary">Satu baris = satu aset fisik. Unit dibentuk otomatis dari <b>penerimaan</b> (sebanyak barang layak). Lengkapi identitas fisik & harga perolehan di sini sebelum <b>Siap Kapitalisasi</b> — data ini menjadi kartu aset tetap di akuntansi.</Typography>
        </Grid>
        <Grid item xs={12} md={5}>
          <Stack spacing={0.5}>
            <Typography variant="caption" color="text.secondary">• <b>Kelompok aset</b> menentukan akun & umur penyusutan di akuntansi; terisi otomatis dari kategori pengajuan. Unit milik leasing otomatis masuk kelompok <b>SGU</b>.</Typography>
            <Typography variant="caption" color="text.secondary">• <b>No. rangka</b> atau <b>serial number</b> wajib untuk kendaraan & alat berat.</Typography>
            <Typography variant="caption" color="text.secondary">• <b>Harga perolehan</b> awal = penawaran vendor tanpa PPN dibagi per unit; koreksi bila harga tiap unit berbeda.</Typography>
            <Typography variant="caption" color="text.secondary">• Unit <b>terkunci</b> setelah Siap Kapitalisasi.</Typography>
          </Stack>
        </Grid>
      </Grid>
    </Paper>

    {!units.length ? <Alert severity="info">Belum ada unit aset. Unit dibentuk saat barang diterima (tab Penerimaan).</Alert> : <>
      <Stack direction={{ xs: 'column', sm: 'row' }} justifyContent="space-between" alignItems={{ sm: 'center' }} gap={1}>
        <Stack direction="row" gap={1} flexWrap="wrap">
          <Chip size="small" label={`Unit: ${units.length} dari ${ordered} dipesan`} />
          <Chip size="small" color={incomplete.length ? 'warning' : 'success'} label={incomplete.length ? `${incomplete.length} unit belum lengkap` : 'Data unit lengkap'} />
          <Chip size="small" variant="outlined" label={`Total harga perolehan: ${money(totalCost)}`} />
          {costBase !== null && Math.abs(costBase - totalCost) >= 0.01 && units.length === ordered && <Chip size="small" color="warning" variant="outlined" label={`Selisih vs penawaran: ${money(totalCost - costBase)}`} />}
        </Stack>
        {canEdit && <Stack direction="row" gap={1}>
          <Button disabled={!changed.length || saving} onClick={() => setEdits({})}>Batal</Button>
          <Button variant="contained" disabled={!changed.length || saving || invalid.length > 0} onClick={save}>{saving ? 'Menyimpan...' : `Simpan perubahan${changed.length ? ` (${changed.length})` : ''}`}</Button>
        </Stack>}
      </Stack>
      {invalid.length > 0 && <Alert severity="warning">{invalid.join(' · ')}</Alert>}
      <Box sx={{ overflowX: 'auto' }}>
        <Table size="small" sx={{ '& th, & td': { whiteSpace: 'nowrap', px: 1, verticalAlign: 'top' } }}>
          <TableHead><TableRow>
            <TableCell>No</TableCell><TableCell>Aset</TableCell><TableCell>Kelompok aset</TableCell>
            {identityFields.map((field) => <TableCell key={field}>{FIELD_LABELS[field]}</TableCell>)}
            <TableCell>{FIELD_LABELS.manufacture_year}</TableCell><TableCell>{FIELD_LABELS.acquisition_cost_candidate}</TableCell>
            <TableCell>Lokasi</TableCell><TableCell>Kepemilikan</TableCell><TableCell>Kapitalisasi</TableCell>
          </TableRow></TableHead>
          <TableBody>
            {units.map((unit, index) => {
              const receipt = receiptOf(unit);
              const [capLabel, capColor] = CAPITALIZATION[unit.capitalization_status] || [humanize(unit.capitalization_status), 'default'];
              const fieldsForType = IDENTITY_FIELDS[typeOf(unit)] || IDENTITY_FIELDS.OTHER;
              return <TableRow key={unit.id} hover sx={changed.includes(unit) ? { bgcolor: 'warning.lighter' } : undefined}>
                <TableCell>{index + 1}</TableCell>
                <TableCell>
                  <Typography variant="body2" fontWeight={650}>{unit.asset_name}</Typography>
                  <Typography variant="caption" color="text.secondary" component="div">{humanize(typeOf(unit))}{unit.component_type ? ` · ${humanize(unit.component_type)}` : ''}{receipt ? ` · ${receipt.receipt_number}` : ''}</Typography>
                  {missingIdentity(unit) && <Typography variant="caption" color="warning.main" component="div">Isi no. rangka atau serial</Typography>}
                </TableCell>
                <TableCell>
                  {unitNeedsGroup(unit, itemOf(unit), purchase) ? <>
                    <TextField select size="small" value={valueOf(unit, 'asset_group_code') || ''} disabled={!canEdit || locked(unit) || saving}
                      onChange={(e) => setValue(unit, 'asset_group_code', e.target.value)} error={missingGroup(unit)} sx={{ minWidth: 240 }}
                      SelectProps={{ displayEmpty: true, renderValue: (value) => (ASSET_GROUPS.find((group) => group.value === (value || derivedGroup(unit))) || {}).label || 'Pilih kelompok' }}>
                      <MenuItem value="">{derivedGroup(unit) ? `Ikut kategori (${(ASSET_GROUPS.find((group) => group.value === derivedGroup(unit)) || {}).label})` : 'Pilih kelompok'}</MenuItem>
                      {ASSET_GROUPS.map((group) => <MenuItem key={group.value} value={group.value}>{group.label}</MenuItem>)}
                    </TextField>
                    {unit.ownership_status === 'FINANCIER_OWNED' && groupOf(unit) && <Typography variant="caption" color="text.secondary" component="div">Dicatat sebagai kelompok SGU</Typography>}
                    {missingGroup(unit) && <Typography variant="caption" color="warning.main" component="div">Pilih kelompok aset</Typography>}
                  </> : <Typography variant="caption" color="text.disabled">Tidak disusutkan / properti</Typography>}
                </TableCell>
                {identityFields.map((field) => <TableCell key={field}>{fieldsForType.includes(field) ? input(unit, field) : <Typography variant="caption" color="text.disabled">—</Typography>}</TableCell>)}
                <TableCell>{input(unit, 'manufacture_year', { width: 90, placeholder: 'YYYY', inputProps: { inputMode: 'numeric', maxLength: 4 } })}</TableCell>
                <TableCell>{input(unit, 'acquisition_cost_candidate', { width: 160, inputProps: { inputMode: 'decimal', style: { textAlign: 'right' } } })}</TableCell>
                <TableCell><Typography variant="body2">{unit.location_business_name || '-'}</Typography><Typography variant="caption" color="text.secondary">{unit.location_branch_name || ''}</Typography></TableCell>
                <TableCell>{unit.ownership_status === 'FINANCIER_OWNED' ? <Tooltip title="Sewa guna usaha: milik leasing sampai transfer kepemilikan"><span>Milik leasing (SGU)</span></Tooltip> : 'Milik perusahaan'}</TableCell>
                <TableCell><Chip size="small" color={capColor} label={capLabel} />{unit.capitalization_status === 'CAPITALIZED' && unit.asset_code_candidate && <Typography variant="caption" color="text.secondary" component="div">{unit.asset_code_candidate}</Typography>}</TableCell>
              </TableRow>;
            })}
          </TableBody>
        </Table>
      </Box>
      {!canEdit && <Typography variant="caption" color="text.secondary">Anda tidak memiliki hak penerimaan aset (receive) untuk mengubah data unit.</Typography>}
    </>}
  </Stack>;
}
