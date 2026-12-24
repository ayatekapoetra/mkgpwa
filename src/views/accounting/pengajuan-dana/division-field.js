/**
 * PRD-KEU-ENT-001 (opsi A) — divisi Pengajuan Dana, satu per PD, dipilih setelah Bisnis Unit.
 * - Bisnis berdivisi tetap (MKG → Rental): otomatis, tidak dipilih.
 * - MTK: Rental, Mining (termasuk barging), Eksplorasi, atau Umum (biaya bersama) — wajib.
 * - Bisnis tanpa routing akuntansi: tidak memakai divisi.
 * Pilihan divisi per unit dikirim server di daftar bisnis unit (pd_division_fixed / pd_division_options).
 */
import { useEffect, useMemo } from 'react';
import { MenuItem, TextField } from '@mui/material';
import { usePublicBisnis } from 'api/bisnis-unit';

export const PD_DIVISION_LABELS = {
  R: 'Rental',
  M: 'Mining (termasuk barging)',
  D: 'Eksplorasi',
  U: 'Umum (biaya bersama)'
};

/** Aturan divisi untuk unit bisnis: { fixed, options, required }. */
export function pdDivisionStateFor(unit) {
  const fixed = unit?.pd_division_fixed || null;
  const options = Array.isArray(unit?.pd_division_options) ? unit.pd_division_options : [];
  return { fixed, options, required: !fixed && options.length > 0 };
}

export function pdDivisionLabel(code) {
  return code ? PD_DIVISION_LABELS[code] || code : '-';
}

/** Nilai filter daftar untuk PD MTK yang divisinya belum dipilih (server: division_code=NONE). */
export const PD_DIVISION_FILTER_NONE = 'NONE';

const PD_DIVISION_FILTER_NONE_LABEL = 'Belum dipilih (MTK)';

/**
 * Pilihan filter Divisi di daftar PD: [{ value, label }].
 * `state` = aturan divisi bisnis terpilih (pdDivisionStateFor); null = semua bisnis → semua divisi + "Belum dipilih".
 */
export function pdDivisionFilterOptions(state) {
  const toOption = (code) => ({ value: code, label: PD_DIVISION_LABELS[code] || code });
  if (!state) return [...Object.keys(PD_DIVISION_LABELS).map(toOption), { value: PD_DIVISION_FILTER_NONE, label: PD_DIVISION_FILTER_NONE_LABEL }];
  if (state.fixed) return [toOption(state.fixed)];
  if (!state.options.length) return [];
  return [...state.options.map(toOption), { value: PD_DIVISION_FILTER_NONE, label: PD_DIVISION_FILTER_NONE_LABEL }];
}

export function pdDivisionFilterLabel(code) {
  return code === PD_DIVISION_FILTER_NONE ? PD_DIVISION_FILTER_NONE_LABEL : pdDivisionLabel(code);
}

export function usePdDivisionState(bisnisId) {
  const { bisnisUnit } = usePublicBisnis();
  const rows = Array.isArray(bisnisUnit) ? bisnisUnit : bisnisUnit?.rows || bisnisUnit?.data || [];
  const unit = rows.find((u) => String(u?.id) === String(bisnisId || '')) || null;
  return useMemo(() => pdDivisionStateFor(unit), [unit]);
}

/**
 * `size` mengikuti input lain di form (mis. "small" di Invoice Eksternal). `compact` = tanpa teks bantuan
 * (hanya pesan error), agar tinggi isian sama dengan isian lain di barisnya.
 */
export default function PdDivisionField({ bisnisId, value, error, touched, setFieldValue, disabled, size, compact = false }) {
  const state = usePdDivisionState(bisnisId);

  // Unit berdivisi tetap (MKG) → isi otomatis; unit tanpa divisi → kosongkan.
  useEffect(() => {
    if (!bisnisId) return;
    if (state.fixed && value !== state.fixed) setFieldValue('division_code', state.fixed);
    else if (!state.fixed && !state.options.length && value) setFieldValue('division_code', '');
  }, [bisnisId, state.fixed, state.options.length, value, setFieldValue]);

  if (bisnisId && state.fixed) {
    return <TextField fullWidth size={size} label="Divisi" value={`${pdDivisionLabel(state.fixed)} (otomatis)`} disabled helperText={compact ? undefined : "Mengikuti bisnis unit"} />;
  }
  if (bisnisId && !state.options.length) {
    return <TextField fullWidth size={size} label="Divisi" value="-" disabled helperText={compact ? undefined : "Bisnis unit ini tidak memakai divisi"} />;
  }
  return (
    <TextField
      select
      fullWidth
      size={size}
      required
      label="Divisi"
      name="division_code"
      value={state.options.includes(value) ? value : ''}
      onChange={(e) => setFieldValue('division_code', e.target.value)}
      disabled={disabled || !bisnisId}
      error={Boolean(touched && error)}
      helperText={(touched && error) || (compact ? undefined : !bisnisId ? 'Pilih Bisnis Unit terlebih dahulu' : 'Biaya dipakai bersama beberapa divisi → pilih Umum')}
      inputProps={{ 'data-testid': 'pd-division' }}
    >
      {state.options.map((code) => (
        <MenuItem key={code} value={code}>
          {PD_DIVISION_LABELS[code] || code}
        </MenuItem>
      ))}
    </TextField>
  );
}
