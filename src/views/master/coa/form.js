'use client';

import { Fragment, useMemo, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { mutate as globalMutate } from 'swr';
import { Alert, Button, CardActions, Chip, Divider, Grid, MenuItem, Stack, TextField, Typography } from '@mui/material';
import { Send2 } from 'iconsax-react';

import MainCard from 'components/MainCard';
import Breadcrumbs from 'components/@extended/Breadcrumbs';
import BtnBack from 'components/BtnBack';
import OptionBisnisUnit from 'components/OptionBisnisUnit';
import { APP_DEFAULT_PATH } from 'config';
import { openNotification } from 'api/notification';
import { COA_KEY, COA_MAPPING_STATUS, COA_PATH, errorMessage, saveCoa, useCoa, useCoaAccess, useCoaMeta } from 'api/master-coa';
import KeuCoaPicker from './KeuCoaPicker';
import { coaRenameState } from './renameRule';

const empty = { bisnis_id: '', kode: '', coa_name: '', coa_tipe: '', coa_grp: '', reff: '', alias: '', aktif: 'Y' };

const notify = (color, title, message) => openNotification({ open: true, title, message, alert: { color } });

/**
 * Tambah / ubah COA mkgapp. Unit bisnis, kode, dan tipe dikunci saat ubah karena sudah dipakai transaksi
 * dan menentukan saldo normal. Pemetaan ke akun mkgkeu hanya untuk tim akuntansi.
 */
function CoaForm({ id = null }) {
  const isEdit = Boolean(id);
  const router = useRouter();
  const { coa, coaLoading, coaError } = useCoa(id);
  const { access } = useCoaAccess();
  const [draft, setDraft] = useState(null);
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState({});

  const initial = useMemo(() => {
    if (!isEdit || !coa) return empty;
    return {
      bisnis_id: String(coa.bisnis_id ?? ''),
      kode: coa.kode || '',
      coa_name: coa.coa_name || '',
      coa_tipe: String(coa.coa_tipe ?? ''),
      coa_grp: coa.coa_grp ? String(coa.coa_grp) : '',
      reff: coa.reff || '',
      alias: coa.alias || '',
      aktif: coa.aktif || 'Y'
    };
  }, [coa, isEdit]);
  const values = draft || initial;
  const set = (patch) => setDraft({ ...values, ...patch });

  const { meta } = useCoaMeta(values.bisnis_id);
  const canEditKeu = Boolean(access?.can_edit_keu);
  const keuOnly = isEdit && canEditKeu && !access?.can_update;
  const canSave = isEdit ? access?.can_update || canEditKeu : access?.can_insert;
  const integrated = values.bisnis_id ? meta.integrated_bisnis_ids.map(String).includes(String(values.bisnis_id)) : true;
  const groups = meta.groups.filter((g) => String(g.coa_tipe) === String(values.coa_tipe) && String(g.bisnis_id) === String(values.bisnis_id));
  const tipe = meta.tipes.find((t) => String(t.id) === String(values.coa_tipe));
  const rename = coaRenameState({ isEdit, keuOnly, integrated, coa, values, statusLabel: COA_MAPPING_STATUS[coa?.keu_mapping_status]?.label });

  const breadcrumbs = [
    { title: 'Home', to: APP_DEFAULT_PATH },
    { title: 'Coa', to: COA_PATH },
    { title: isEdit ? coa?.kode || 'Ubah' : 'Tambah' }
  ];

  const validate = () => {
    const next = {};
    if (!isEdit) {
      if (!values.bisnis_id) next.bisnis_id = 'Unit bisnis wajib dipilih';
      if (!/^[0-9A-Za-z.-]{1,30}$/.test(values.kode.trim())) next.kode = 'Kode wajib diisi (angka/huruf/titik, maks. 30 karakter)';
      if (!values.coa_tipe) next.coa_tipe = 'Tipe akun wajib dipilih';
    }
    if (!keuOnly && !values.coa_name.trim()) next.coa_name = 'Nama akun wajib diisi';
    else if (rename.locked && isEdit && values.coa_name.trim() !== (coa?.coa_name || '').trim()) next.coa_name = rename.reason;
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const submit = async (event) => {
    event.preventDefault();
    if (!validate()) return;
    const payload = keuOnly
      ? { alias: values.alias }
      : {
          coa_name: values.coa_name.trim(),
          coa_grp: values.coa_grp,
          reff: values.reff,
          ...(canEditKeu ? { alias: values.alias } : {}),
          ...(isEdit ? { aktif: values.aktif } : { bisnis_id: values.bisnis_id, kode: values.kode.trim(), coa_tipe: values.coa_tipe })
        };
    setSaving(true);
    try {
      const resp = await saveCoa(id, payload);
      await globalMutate((key) => typeof key === 'string' && key.startsWith(COA_KEY));
      const warning = resp?.diagnostic?.warning;
      const notice = resp?.diagnostic?.notice;
      const extra = [notice, warning].filter(Boolean).join(' ');
      notify(warning ? 'warning' : 'success', warning ? 'Tersimpan dengan catatan' : 'Tersimpan', `COA ${isEdit ? 'diperbarui' : 'dibuat'}.${extra ? ` ${extra}` : ''}`);
      router.push(COA_PATH);
    } catch (err) {
      notify('error', 'Gagal', errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  if (isEdit && coaLoading) return <Typography>Memuat…</Typography>;
  if (isEdit && (coaError || !coa)) {
    return (
      <MainCard title={<BtnBack href={COA_PATH} />}>
        <Typography color="error">{errorMessage(coaError, 'COA tidak ditemukan')}</Typography>
      </MainCard>
    );
  }

  const status = isEdit ? COA_MAPPING_STATUS[coa.keu_mapping_status] : null;

  return (
    <Fragment>
      <Breadcrumbs custom heading={isEdit ? 'Ubah COA' : 'Tambah COA'} links={breadcrumbs} />
      <MainCard title={<BtnBack href={COA_PATH} />}>
        {access && !canSave ? <Alert severity="info" sx={{ mb: 3 }}>Anda hanya memiliki akses baca untuk COA.</Alert> : null}
        {keuOnly ? (
          <Alert severity="info" sx={{ mb: 3 }}>
            Sebagai tim akuntansi Anda dapat mengubah pemetaan ke akun mkgkeu. Kolom lain hanya dapat diubah oleh pemegang hak ubah menu ini.
          </Alert>
        ) : null}

        <form noValidate onSubmit={submit}>
          <Grid container spacing={2.5}>
            <Grid item xs={12}>
              <Typography variant="subtitle1">Data akun</Typography>
            </Grid>
            <Grid item xs={12} md={6}>
              <OptionBisnisUnit
                label="Unit Bisnis"
                name="bisnis_id"
                value={values.bisnis_id}
                disabled={isEdit}
                error={errors.bisnis_id}
                touched={Boolean(errors.bisnis_id)}
                setFieldValue={(_n, v) => set({ bisnis_id: v, coa_grp: '', alias: '' })}
              />
            </Grid>
            <Grid item xs={12} md={6}>
              <TextField
                select
                fullWidth
                label="Tipe akun"
                value={values.coa_tipe}
                disabled={isEdit}
                onChange={(e) => set({ coa_tipe: e.target.value, coa_grp: '', alias: '' })}
                error={Boolean(errors.coa_tipe)}
                helperText={errors.coa_tipe || (tipe ? `Saldo normal ${tipe.dk === 'k' ? 'kredit' : 'debit'} · dipetakan ke akun ${tipe.keu_type_label || '-'} di mkgkeu` : ' ')}
              >
                {meta.tipes.map((t) => (
                  <MenuItem key={t.id} value={String(t.id)}>
                    {t.kode} — {t.name}
                  </MenuItem>
                ))}
              </TextField>
            </Grid>
            <Grid item xs={12} md={3}>
              <TextField
                fullWidth
                label="Kode"
                value={values.kode}
                disabled={isEdit}
                onChange={(e) => set({ kode: e.target.value })}
                error={Boolean(errors.kode)}
                helperText={errors.kode || (isEdit ? 'Kode tidak dapat diubah' : 'Mis. 500.45')}
                inputProps={{ maxLength: 30, style: { fontFamily: 'monospace' } }}
              />
            </Grid>
            <Grid item xs={12} md={9}>
              <TextField
                fullWidth
                label="Nama akun"
                value={values.coa_name}
                disabled={keuOnly || (rename.locked && values.coa_name.trim() === (coa?.coa_name || '').trim())}
                onChange={(e) => set({ coa_name: e.target.value })}
                error={Boolean(errors.coa_name)}
                helperText={errors.coa_name || rename.reason || ' '}
                inputProps={{ maxLength: 100 }}
              />
            </Grid>
            {rename.notice ? (
              <Grid item xs={12}>
                <Alert severity="info">{rename.notice}</Alert>
              </Grid>
            ) : null}
            <Grid item xs={12} md={4}>
              <TextField select fullWidth label="Grup (opsional)" value={values.coa_grp} disabled={keuOnly || !groups.length} onChange={(e) => set({ coa_grp: e.target.value })}>
                <MenuItem value="">Tanpa grup</MenuItem>
                {groups.map((g) => (
                  <MenuItem key={g.id} value={String(g.id)}>
                    {g.kode} {g.grp_name}
                  </MenuItem>
                ))}
              </TextField>
            </Grid>
            <Grid item xs={12} md={4}>
              <TextField
                select
                fullWidth
                label="Referensi sistem (opsional)"
                value={values.reff}
                disabled={keuOnly}
                onChange={(e) => set({ reff: e.target.value })}
                helperText="Penanda yang dibaca fitur lain (mis. ppn-masukan). Biarkan kosong bila ragu."
              >
                <MenuItem value="">Tanpa referensi</MenuItem>
                {[...new Set([...meta.reffs, values.reff].filter(Boolean))].map((r) => (
                  <MenuItem key={r} value={r}>
                    {r}
                  </MenuItem>
                ))}
              </TextField>
            </Grid>
            {isEdit ? (
              <Grid item xs={12} md={4}>
                <TextField select fullWidth label="Status" value={values.aktif} disabled={keuOnly} onChange={(e) => set({ aktif: e.target.value })}>
                  <MenuItem value="Y">Aktif</MenuItem>
                  <MenuItem value="N">Nonaktif</MenuItem>
                </TextField>
              </Grid>
            ) : null}

            <Grid item xs={12}>
              <Divider />
            </Grid>
            <Grid item xs={12}>
              <Stack direction="row" spacing={1} alignItems="center">
                <Typography variant="subtitle1">Pemetaan ke mkgkeu</Typography>
                {status ? <Chip size="small" variant="light" color={status.color} label={status.label} /> : null}
              </Stack>
              <Typography variant="caption" color="text.secondary">
                Jurnal otomatis dari transaksi yang memakai COA ini akan diposting ke akun mkgkeu yang dipilih.
              </Typography>
            </Grid>
            <Grid item xs={12} md={8}>
              {canEditKeu ? (
                <KeuCoaPicker
                  bisnisId={values.bisnis_id}
                  coaTipe={values.coa_tipe}
                  coaName={values.coa_name}
                  integrated={integrated}
                  value={values.alias}
                  onChange={(alias) => set({ alias })}
                />
              ) : (
                <Typography variant="body2">
                  {coa?.alias ? `${coa.alias} ${coa.keu_coa_name || ''}` : 'Belum dipetakan'}
                  <Typography component="span" variant="caption" color="text.secondary" sx={{ display: 'block' }}>
                    Hanya tim akuntansi (administrator, developer, akunting) yang dapat mengubah pemetaan.
                  </Typography>
                </Typography>
              )}
            </Grid>
            {isEdit && coa?.sibling_mappings?.length ? (
              <Grid item xs={12} md={4}>
                <Typography variant="caption" color="text.secondary">
                  Akun mkgkeu {coa.alias} juga dipakai oleh:
                </Typography>
                {coa.sibling_mappings.map((s) => (
                  <Typography key={s.id} variant="body2">
                    {s.kode} {s.coa_name}
                  </Typography>
                ))}
              </Grid>
            ) : null}

            <Grid item xs={12}>
              <CardActions sx={{ px: 0 }}>
                <Button component={Link} href={COA_PATH} variant="outlined" color="secondary">
                  Batal
                </Button>
                <Button type="submit" variant="contained" startIcon={<Send2 />} disabled={saving || (access && !canSave)}>
                  {saving ? 'Menyimpan…' : isEdit ? 'Simpan perubahan' : 'Simpan'}
                </Button>
              </CardActions>
            </Grid>
          </Grid>
        </form>
      </MainCard>
    </Fragment>
  );
}

export function CreateCoaScreen() {
  return <CoaForm />;
}

export function EditCoaScreen() {
  const { id } = useParams();
  return <CoaForm id={id} />;
}
