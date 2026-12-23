'use client';

import { Fragment, useMemo, useState } from 'react';
import WalletSaldoCell from './wallet-saldo-cell';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { mutate as globalMutate } from 'swr';

import { Alert, CardActions, Grid, Button, Stack, Typography, Divider } from '@mui/material';

import { Building3, CardCoin, Hashtag, Send2, WalletMoney, Book1 } from 'iconsax-react';
import { Formik, Form } from 'formik';
import * as Yup from 'yup';

import MainCard from 'components/MainCard';
import { APP_DEFAULT_PATH } from 'config';
import Breadcrumbs from 'components/@extended/Breadcrumbs';
import BtnBack from 'components/BtnBack';
import InputForm from 'components/InputForm';
import SelectForm from 'components/SelectForm';
import OptionBisnisUnit from 'components/OptionBisnisUnit';
import OptionKeuCoa from 'components/OptionKeuCoa';

import { openNotification } from 'api/notification';
import {
  AKUN_TYPES,
  errorMessage,
  keuSyncNotice,
  saveAkunKasBank,
  syncAkunKeu,
  useAkunKasBankAccess,
  useShowAkunKasBank
} from 'api/akun-kas-bank';
import { mappingStatusOf } from './listtable';

const aktifOptions = [
  { key: 'Y', teks: 'Aktif' },
  { key: 'N', teks: 'Nonaktif' }
];

const emptyValues = { bisnis_id: '', initial: '', name: '', rekening: '', keu_coa_code: '', aktif: 'Y' };

const notify = (color, title, message) => openNotification({ open: true, title, message, alert: { color } });

/**
 * Form tambah / ubah Akun Bank & Akun Kas.
 * - Unit bisnis dikunci saat edit (bank/kas yang sudah bertransaksi tidak boleh pindah perusahaan).
 * - Saldo hanya ditampilkan; saldo awal tetap lewat OLD-WEB karena ikut membuat jurnal legacy.
 */
export default function AkunKasBankForm({ type = 'bank', id = null }) {
  const cfg = AKUN_TYPES[type];
  const isEdit = Boolean(id);
  const route = useRouter();
  const [saving, setSaving] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const { akun, akunLoading, akunError, akunMutate } = useShowAkunKasBank(type, id);
  const { access } = useAkunKasBankAccess(type);

  // Akun KEU langsung menjadi mapping aktif di mkgkeu → hanya peran akuntansi yang boleh mengubahnya.
  const canEditKeu = Boolean(access?.can_edit_keu);
  // Peran akuntansi tanpa hak ubah menu: hanya kolom Akun KEU yang bisa disimpan.
  const keuOnly = isEdit && canEditKeu && !access?.can_update;
  const canSave = isEdit ? access?.can_update || canEditKeu : access?.can_insert;
  const NameIcon = type === 'bank' ? CardCoin : WalletMoney;

  const breadcrumbLinks = [
    { title: 'Home', to: APP_DEFAULT_PATH },
    { title: cfg.title, to: cfg.path },
    { title: isEdit ? 'Edit' : 'Create' }
  ];

  const initialValues = useMemo(() => {
    if (!isEdit || !akun) return emptyValues;
    return {
      bisnis_id: akun.bisnis_id != null ? String(akun.bisnis_id) : '',
      initial: akun.initial || '',
      name: akun.name || '',
      rekening: akun.rekening || '',
      keu_coa_code: akun.keu_coa_code || '',
      aktif: akun.aktif || 'Y'
    };
  }, [akun, isEdit]);

  const validationSchema = Yup.object({
    bisnis_id: Yup.string().required('Unit bisnis wajib dipilih'),
    name: Yup.string().trim().required('Nama wajib diisi').max(50, 'Nama maksimal 50 karakter'),
    keu_coa_code: Yup.string().max(30, 'Kode akun KEU maksimal 30 karakter'),
    ...(type === 'bank'
      ? {
          initial: Yup.string().trim().required('Initial wajib diisi').max(10, 'Initial maksimal 10 karakter'),
          rekening: Yup.string().trim().required('Nomor rekening wajib diisi').max(50, 'Nomor rekening maksimal 50 karakter')
        }
      : {})
  });

  const onSubmitHandle = async (values) => {
    const payload = keuOnly
      ? { keu_coa_code: values.keu_coa_code || '' }
      : {
          name: values.name,
          // Bukan peran akuntansi: kode tidak dikirim agar tidak diubah.
          ...(canEditKeu ? { keu_coa_code: values.keu_coa_code || '' } : {}),
          ...(type === 'bank' ? { initial: values.initial, rekening: values.rekening } : {}),
          ...(isEdit ? { aktif: values.aktif } : { bisnis_id: values.bisnis_id })
        };

    setSaving(true);
    try {
      const resp = await saveAkunKasBank(type, id, payload);
      await globalMutate((key) => typeof key === 'string' && key.startsWith(cfg.key));
      const warning = resp?.diagnostic?.warning;
      const sync = keuSyncNotice(resp?.keu_sync);
      const saved = `${cfg.title} ${isEdit ? 'diupdate' : 'dibuat'}.`;
      if (sync?.color === 'warning') notify('warning', 'warning', `${saved} ${sync.message}${warning ? ` ${warning}` : ''}`);
      else if (warning) notify('warning', 'warning', `${saved} ${warning}${sync ? ` ${sync.message}` : ''}`);
      else notify('success', 'success', `${saved}${sync ? ` ${sync.message}` : ''}`);
      route.push(cfg.path);
    } catch (err) {
      notify('error', 'error', errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  if (isEdit && akunLoading) return <Typography variant="body1">Loading...</Typography>;
  if (isEdit && (akunError || !akun)) {
    return (
      <MainCard title={<BtnBack href={cfg.path} />} content={true}>
        <Typography color="error">{errorMessage(akunError, `${cfg.title} tidak ditemukan`)}</Typography>
      </MainCard>
    );
  }

  const status = isEdit && akun ? mappingStatusOf(akun) : null;

  const syncHandle = async () => {
    setSyncing(true);
    try {
      const resp = await syncAkunKeu(type, id);
      await akunMutate();
      await globalMutate((key) => typeof key === 'string' && key.startsWith(`${cfg.key}/list`));
      const sync = keuSyncNotice(resp?.keu_sync) || { color: 'success', message: 'Mapping akun KEU sudah sesuai.' };
      notify(sync.color, sync.color, sync.message);
    } catch (err) {
      notify('error', 'error', errorMessage(err, 'Sinkron Akun KEU gagal'));
    } finally {
      setSyncing(false);
    }
  };

  return (
    <Fragment>
      <Breadcrumbs custom heading={`${isEdit ? 'Edit' : 'Add'} ${cfg.title}`} links={breadcrumbLinks} />
      <MainCard title={<BtnBack href={cfg.path} />} secondary={null} content={true}>
        {access && !canSave ? (
          <Alert severity="info" sx={{ mb: 3 }}>
            Anda hanya memiliki akses baca untuk {cfg.title.toLowerCase()}.
          </Alert>
        ) : null}
        {keuOnly ? (
          <Alert severity="info" sx={{ mb: 3 }}>
            Sebagai tim akuntansi Anda dapat mengubah Akun KEU. Kolom lain hanya dapat diubah oleh pemegang hak ubah menu ini.
          </Alert>
        ) : null}

        <Formik initialValues={initialValues} enableReinitialize={true} validationSchema={validationSchema} onSubmit={onSubmitHandle}>
          {({ errors, handleChange, handleSubmit, touched, values, setFieldValue }) => (
            <Form noValidate onSubmit={handleSubmit}>
              <Grid container spacing={2} alignItems="flex-start" justifyContent="flex-start">
                <Grid item xs={12} sm={6} sx={{ mb: 4 }}>
                  <OptionBisnisUnit
                    label="Unit Bisnis"
                    name="bisnis_id"
                    value={values.bisnis_id}
                    disabled={isEdit}
                    error={errors.bisnis_id}
                    touched={touched.bisnis_id}
                    startAdornment={<Building3 />}
                    setFieldValue={(name, value) => {
                      setFieldValue(name, value);
                      setFieldValue('keu_coa_code', '');
                    }}
                  />
                  {isEdit ? (
                    <Typography variant="caption" color="text.secondary">
                      Unit bisnis tidak dapat diubah. Nonaktifkan akun ini lalu buat akun baru bila salah unit bisnis.
                    </Typography>
                  ) : null}
                </Grid>

                {type === 'bank' ? (
                  <>
                    <Grid item xs={12} sm={2} sx={{ mb: 4 }}>
                      <InputForm
                        label="Initial"
                        type="text"
                        name="initial"
                        readOnly={keuOnly}
                        errors={errors.initial}
                        touched={touched.initial}
                        value={values.initial}
                        onChange={handleChange}
                        startAdornment={<CardCoin />}
                      />
                      {Boolean(touched.initial && errors.initial) && (
                        <Typography variant="body2" color="error" gutterBottom>
                          {errors.initial}
                        </Typography>
                      )}
                    </Grid>
                    <Grid item xs={12} sm={4} sx={{ mb: 4 }}>
                      <InputForm
                        label="No. Rekening"
                        type="text"
                        name="rekening"
                        readOnly={keuOnly}
                        errors={errors.rekening}
                        touched={touched.rekening}
                        value={values.rekening}
                        onChange={handleChange}
                        startAdornment={<Hashtag />}
                      />
                      {Boolean(touched.rekening && errors.rekening) && (
                        <Typography variant="body2" color="error" gutterBottom>
                          {errors.rekening}
                        </Typography>
                      )}
                    </Grid>
                  </>
                ) : null}

                <Grid item xs={12} sm={6} sx={{ mb: 4 }}>
                  <InputForm
                    label={type === 'bank' ? 'Nama Bank' : 'Nama Kas'}
                    type="text"
                    name="name"
                    readOnly={keuOnly}
                    errors={errors.name}
                    touched={touched.name}
                    value={values.name}
                    onChange={handleChange}
                    startAdornment={<NameIcon />}
                  />
                  {Boolean(touched.name && errors.name) && (
                    <Typography variant="body2" color="error" gutterBottom>
                      {errors.name}
                    </Typography>
                  )}
                </Grid>

                {isEdit ? (
                  <Grid item xs={12} sm={6} sx={{ mb: 4 }}>
                    <SelectForm
                      label="Status Aktif"
                      name="aktif"
                      disabled={keuOnly}
                      value={values.aktif}
                      array={aktifOptions}
                      onChange={handleChange}
                      touched={touched}
                      errors={errors}
                      startAdornment={<Building3 />}
                    />
                  </Grid>
                ) : null}

                <Grid item xs={12}>
                  <Divider sx={{ mb: 2 }}>
                    <Typography variant="subtitle2" color="text.secondary">
                      Mapping Akunting (KEU)
                    </Typography>
                  </Divider>
                </Grid>

                <Grid item xs={12} sm={6} sx={{ mb: 4 }}>
                  <OptionKeuCoa
                    type={type}
                    bisnisId={values.bisnis_id}
                    label="Akun KEU"
                    name="keu_coa_code"
                    value={values.keu_coa_code}
                    disabled={!canEditKeu}
                    error={errors.keu_coa_code}
                    touched={touched.keu_coa_code}
                    startAdornment={<Book1 />}
                    setFieldValue={setFieldValue}
                  />
                  <Typography variant="caption" color="text.secondary">
                    {canEditKeu
                      ? 'Disimpan langsung menjadi mapping aktif di KEU (akun kas/bank untuk Pengajuan Dana dan pembayaran).'
                      : 'Hanya tim akuntansi (administrator, developer, akunting) yang dapat mengisi atau mengubah Akun KEU.'}
                  </Typography>
                </Grid>

                {isEdit ? (
                  <Grid item xs={12} sm={6} sx={{ mb: 4 }}>
                    <Stack spacing={1}>
                      <Typography variant="caption" color="text.secondary">
                        Status mapping tersimpan
                      </Typography>
                      <Typography variant="subtitle1" color={status ? `${status.color}.main` : 'text.primary'}>
                        {status?.label || '-'}
                        {akun?.keu_coa_name ? ` — ${akun.keu_coa_code} ${akun.keu_coa_name}` : ''}
                      </Typography>
                      {akun?.keu_mapping?.warning ? (
                        <Typography variant="caption" color="text.secondary">
                          {akun.keu_mapping.warning}
                        </Typography>
                      ) : null}
                      {canEditKeu && akun?.keu_mapping && akun.keu_mapping.status !== 'NOT_INTEGRATED' ? (
                        <Button size="small" variant="outlined" onClick={syncHandle} disabled={syncing} sx={{ alignSelf: 'flex-start' }}>
                          {syncing ? 'Menyinkronkan...' : 'Sinkronkan ke KEU'}
                        </Button>
                      ) : null}
                      {/* PRD-KEU-ENT-001 §18.6a: saldo dari buku besar mkgkeu, bukan saldo_rill lama. */}
                      <Stack direction="row" spacing={1} alignItems="center">
                        <Typography variant="caption" color="text.secondary">Saldo buku (mkgkeu):</Typography>
                        <WalletSaldoCell type={type} row={akun} />
                      </Stack>
                    </Stack>
                  </Grid>
                ) : null}

                <Grid item xs={12}>
                  <CardActions>
                    <Button component={Link} href={cfg.path} variant="outlined" color="secondary">
                      Batal
                    </Button>
                    <Button type="submit" variant="contained" startIcon={<Send2 />} disabled={saving || (access && !canSave)}>
                      {saving ? 'Menyimpan...' : isEdit ? 'Update' : 'Simpan'}
                    </Button>
                  </CardActions>
                </Grid>
              </Grid>
            </Form>
          )}
        </Formik>
      </MainCard>
    </Fragment>
  );
}
