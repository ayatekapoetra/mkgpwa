'use client';

import Link from 'next/link';
import { Box, Button, CardActions, Grid, Stack, Typography, CircularProgress } from '@mui/material';
import { alpha, useTheme } from '@mui/material/styles';
import { Formik, Form } from 'formik';
import * as Yup from 'yup';

import { Box as BoxIcon, Code, Send2, Trash, InfoCircle } from 'iconsax-react';

import InputForm from 'components/InputForm';
import { getBarangRackError, getBarangRackFieldErrors } from 'api/barang-rack';
import { openNotification } from 'api/notification';
import { useBarangRackGudang } from 'api/barang-rack';

import OptionGudangRack from './option-gudang';

// Selaras dengan validasi BE (kolom latin1, kode max 15, nama max 255).
export const rackValidationSchema = Yup.object({
  gudang_id: Yup.string().required('Gudang wajib dipilih'),
  kode: Yup.string()
    .trim()
    .required('Kode rack wajib diisi')
    .max(15, 'Kode rack maksimal 15 karakter')
    .matches(/^[\x21-\x7E]+$/, 'Kode rack hanya boleh huruf, angka, dan simbol tanpa spasi'),
  nama: Yup.string()
    .trim()
    .required('Nama rack wajib diisi')
    .max(255, 'Nama rack maksimal 255 karakter')
    .matches(/^[\x20-\x7E\xA0-\xFF]+$/, 'Nama rack mengandung karakter yang tidak didukung')
});

function RackLabelPreview({ values, locked }) {
  const theme = useTheme();
  const { gudang } = useBarangRackGudang();
  const g = gudang.find((row) => String(row.id) === String(values.gudang_id || ''));

  return (
    <Box
      sx={{
        position: 'relative',
        overflow: 'hidden',
        borderRadius: 2,
        p: 2.5,
        color: '#fff',
        background: `linear-gradient(135deg, ${theme.palette.primary.dark} 0%, ${theme.palette.primary.main} 55%, ${theme.palette.primary.light} 100%)`,
        boxShadow: `0 10px 30px ${alpha(theme.palette.primary.main, 0.25)}`
      }}
    >
      <Box sx={{ position: 'absolute', right: -30, bottom: -30, width: 140, height: 140, borderRadius: '50%', bgcolor: alpha('#fff', 0.08) }} />
      <Box sx={{ position: 'absolute', right: 40, top: -40, width: 90, height: 90, borderRadius: '50%', bgcolor: alpha('#fff', 0.06) }} />
      <Stack spacing={1.5} sx={{ position: 'relative' }}>
        <Stack direction="row" justifyContent="space-between" alignItems="center">
          <Typography variant="caption" sx={{ opacity: 0.85, letterSpacing: 1, textTransform: 'uppercase', fontWeight: 600 }}>
            Label Rack
          </Typography>
          <BoxIcon size={22} variant="Bulk" color="#fff" />
        </Stack>
        <Typography
          sx={{
            fontFamily: 'monospace',
            fontWeight: 800,
            fontSize: { xs: 28, sm: 34 },
            letterSpacing: 2,
            lineHeight: 1.1,
            wordBreak: 'break-all'
          }}
        >
          {(values.kode || '').trim().toUpperCase() || 'KODE-RACK'}
        </Typography>
        <Typography variant="subtitle1" sx={{ opacity: 0.95, minHeight: 24 }}>
          {values.nama || 'Nama / lokasi rack'}
        </Typography>
        <Box sx={{ height: '1px', bgcolor: alpha('#fff', 0.25) }} />
        <Stack direction="row" justifyContent="space-between" alignItems="flex-end" spacing={1}>
          <Stack sx={{ minWidth: 0 }}>
            <Typography variant="caption" sx={{ opacity: 0.75 }}>
              Gudang
            </Typography>
            <Typography variant="body2" fontWeight={700} noWrap>
              {g ? `${g.kode} · ${g.nama}` : '-'}
            </Typography>
          </Stack>
          {locked ? (
            <Typography variant="caption" sx={{ px: 1, py: 0.25, borderRadius: 1, bgcolor: alpha('#fff', 0.18), flexShrink: 0 }}>
              Berisi stok
            </Typography>
          ) : null}
        </Stack>
      </Stack>
    </Box>
  );
}

function Tips({ gudangLocked }) {
  const items = [
    'Kode rack unik per gudang (hanya dibanding dengan rack aktif).',
    'Kode otomatis disimpan huruf besar, tanpa spasi, maksimal 15 karakter.',
    'Cycle time & tanggal stockopname dikelola dari menu Rack Cycle Time / Stockopname.'
  ];
  if (gudangLocked) items.unshift('Gudang terkunci karena rack masih berisi stok. Transfer/kosongkan stok untuk memindahkan rack.');
  return (
    <Stack spacing={1} sx={{ p: 2, borderRadius: 2, border: '1px dashed', borderColor: 'divider' }}>
      <Stack direction="row" spacing={1} alignItems="center">
        <InfoCircle size={18} variant="Bulk" />
        <Typography variant="subtitle2">Catatan</Typography>
      </Stack>
      {items.map((t) => (
        <Typography key={t} variant="caption" color="text.secondary" component="div" sx={{ pl: 3.25, position: 'relative' }}>
          <Box component="span" sx={{ position: 'absolute', left: 12, top: 7, width: 4, height: 4, borderRadius: '50%', bgcolor: 'text.disabled' }} />
          {t}
        </Typography>
      ))}
    </Stack>
  );
}

/**
 * Form rack (create & edit). `onSubmit(values)` harus mengembalikan promise;
 * error dari BE dipetakan ke field (validasi / kode duplikat).
 */
export default function RackForm({ initialValues, onSubmit, submitLabel = 'Simpan', onDelete, gudangLocked = false, aside = null }) {
  const handleSubmit = async (values, helpers) => {
    const payload = {
      gudang_id: Number(values.gudang_id),
      kode: values.kode.trim().toUpperCase(),
      nama: values.nama.trim().replace(/\s+/g, ' ')
    };
    try {
      await onSubmit(payload);
    } catch (err) {
      const fieldErrors = getBarangRackFieldErrors(err);
      if (err?.diagnostic?.code === 'DUPLICATE_KODE') fieldErrors.kode = getBarangRackError(err);
      if (Object.keys(fieldErrors).length) helpers.setErrors(fieldErrors);
      openNotification({ open: true, title: 'error', message: getBarangRackError(err, 'Gagal menyimpan data'), alert: { color: 'error' } });
    }
  };

  return (
    <Formik initialValues={initialValues} enableReinitialize validationSchema={rackValidationSchema} onSubmit={handleSubmit}>
      {({ errors, touched, values, handleChange, handleBlur, setFieldValue, setFieldTouched, isSubmitting }) => (
        <Form noValidate>
          <Grid container spacing={3}>
            <Grid item xs={12} md={7}>
              <Grid container spacing={2} alignItems="flex-start">
                <Grid item xs={12} sx={{ mb: 2 }}>
                  <OptionGudangRack
                    value={values.gudang_id}
                    disabled={gudangLocked}
                    onChange={(id) => {
                      setFieldValue('gudang_id', id);
                      setFieldTouched('gudang_id', true, false);
                    }}
                    label="Gudang"
                    error={touched.gudang_id && errors.gudang_id}
                    helperText={touched.gudang_id && errors.gudang_id}
                  />
                </Grid>
                <Grid item xs={12} sm={5} sx={{ mb: 2 }}>
                  <InputForm
                    label="Kode Rack"
                    type="text"
                    name="kode"
                    placeholder="mis. 03-3-05C3A"
                    errors={errors}
                    touched={touched.kode}
                    value={values.kode}
                    onBlur={handleBlur}
                    onChange={(e) => setFieldValue('kode', e.target.value.toUpperCase().replace(/\s/g, ''))}
                    startAdornment={<Code style={{ marginRight: 8 }} />}
                  />
                  <Typography variant="caption" color={values.kode.length > 15 ? 'error' : 'text.secondary'} sx={{ display: 'block', textAlign: 'right', mt: 0.5 }}>
                    {values.kode.length}/15
                  </Typography>
                </Grid>
                <Grid item xs={12} sm={7} sx={{ mb: 2 }}>
                  <InputForm
                    label="Nama Rack"
                    type="text"
                    name="nama"
                    placeholder="mis. Rak Filter Kontainer Hijau"
                    errors={errors}
                    touched={touched.nama}
                    value={values.nama}
                    onBlur={handleBlur}
                    onChange={handleChange}
                    startAdornment={<BoxIcon style={{ marginRight: 8 }} />}
                  />
                </Grid>
                <Grid item xs={12}>
                  <CardActions sx={{ px: 0, flexWrap: 'wrap', gap: 1 }}>
                    <Button component={Link} href="/barang-rack" variant="outlined" color="secondary">
                      Batal
                    </Button>
                    {onDelete ? (
                      <Button onClick={onDelete} variant="outlined" color="error" startIcon={<Trash />}>
                        Hapus
                      </Button>
                    ) : null}
                    <Button
                      type="submit"
                      variant="contained"
                      disabled={isSubmitting}
                      startIcon={isSubmitting ? <CircularProgress size={16} color="inherit" /> : <Send2 />}
                    >
                      {submitLabel}
                    </Button>
                  </CardActions>
                </Grid>
              </Grid>
            </Grid>
            <Grid item xs={12} md={5}>
              <Stack spacing={2}>
                <RackLabelPreview values={values} locked={gudangLocked} />
                {aside}
                <Tips gudangLocked={gudangLocked} />
              </Stack>
            </Grid>
          </Grid>
        </Form>
      )}
    </Formik>
  );
}
