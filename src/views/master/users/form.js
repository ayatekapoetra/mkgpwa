'use client';

import { Fragment, useEffect, useMemo, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { mutate as globalMutate } from 'swr';
import {
  Alert,
  Autocomplete,
  Box,
  Button,
  CardActions,
  Chip,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  Grid,
  MenuItem,
  Stack,
  TextField,
  Tooltip,
  Typography
} from '@mui/material';
import { Key, Send2, TickCircle } from 'iconsax-react';

import MainCard from 'components/MainCard';
import Breadcrumbs from 'components/@extended/Breadcrumbs';
import BtnBack from 'components/BtnBack';
import useDebouncedValue from 'hooks/useDebouncedValue';
import { APP_DEFAULT_PATH } from 'config';
import { openNotification } from 'api/notification';
import {
  JENKEL_OPTIONS,
  USERS_KEY,
  USERS_PATH,
  checkUsername,
  errorMessage,
  fieldErrors,
  resetUserPassword,
  updateUser,
  useUserAccess,
  useUserDetail,
  useUserMeta
} from 'api/master-users';

const notify = (color, title, message) => openNotification({ open: true, title, message, alert: { color } });

const fromUser = (u) => ({
  username: u.username || '',
  email: u.email || '',
  usertype: u.usertype || '',
  nama_lengkap: u.nama_lengkap || '',
  handphone: u.handphone || '',
  telephone: u.telephone || '',
  alamat: u.alamat || '',
  jenkel: u.jenkel || '',
  bisnis_unit_ids: (u.bisnis_unit_ids || []).map(Number)
});

const fmtDate = (v) => (v ? new Date(v).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' }) : '–');

/** Cek ketersediaan username saat diubah (debounce). */
export function useUsernameCheck(username, original, userId) {
  const value = username.replace(/\s+/g, ' ').trim();
  const debounced = useDebouncedValue(value, 400);
  const [state, setState] = useState({ checking: false, available: true, message: null });

  useEffect(() => {
    if (!debounced || debounced === original) {
      setState({ checking: false, available: true, message: null });
      return undefined;
    }
    let alive = true;
    setState((s) => ({ ...s, checking: true }));
    checkUsername(debounced, userId)
      .then((r) => alive && setState({ checking: false, available: r.available !== false, message: r.message || null }))
      .catch(() => alive && setState({ checking: false, available: true, message: null }));
    return () => {
      alive = false;
    };
  }, [debounced, original, userId]);

  return { ...state, pending: value !== debounced && value !== original };
}

function ResetPasswordDialog({ open, user, defaultPassword, onClose }) {
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(null);

  useEffect(() => {
    if (open) setDone(null);
  }, [open]);

  const submit = async () => {
    setBusy(true);
    try {
      const result = await resetUserPassword(user.id);
      setDone(result);
    } catch (err) {
      notify('error', 'Gagal reset password', errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open={open} onClose={busy ? undefined : onClose} fullWidth maxWidth="xs" PaperProps={{ sx: { borderRadius: 3 } }}>
      <DialogTitle sx={{ display: 'flex', alignItems: 'center', gap: 1.25 }}>
        <Box sx={{ width: 40, height: 40, borderRadius: '50%', display: 'grid', placeItems: 'center', bgcolor: done ? 'success.lighter' : 'warning.lighter', color: done ? 'success.dark' : 'warning.dark' }}>
          {done ? <TickCircle size={22} /> : <Key size={22} />}
        </Box>
        <Box>
          <Typography variant="h5">{done ? 'Password direset' : 'Reset password?'}</Typography>
          <Typography variant="body2" color="text.secondary">
            {user?.username}
          </Typography>
        </Box>
      </DialogTitle>
      <DialogContent>
        {done ? (
          <Stack spacing={1.5}>
            <Typography variant="body2">Password baru user ini:</Typography>
            <Box sx={{ px: 2, py: 1.25, borderRadius: 2, bgcolor: 'secondary.lighter', fontFamily: 'monospace', fontSize: '1.1rem', fontWeight: 700, textAlign: 'center' }}>
              {done.password}
            </Box>
            <Typography variant="body2" color="text.secondary">
              Sampaikan ke user dan minta segera menggantinya lewat menu profil. Password ini berlaku untuk login berikutnya; perangkat yang sedang login tetap
              masuk sampai user logout.
            </Typography>
          </Stack>
        ) : (
          <Stack spacing={1.5}>
            <Typography variant="body2">
              Password <b>{user?.username}</b> akan diganti menjadi{' '}
              <Box component="span" sx={{ fontFamily: 'monospace', fontWeight: 700 }}>
                {defaultPassword}
              </Box>
              .
            </Typography>
            <Alert severity="warning" sx={{ borderRadius: 2 }}>
              Password lama langsung tidak berlaku untuk login dan tidak dapat dipulihkan.
            </Alert>
          </Stack>
        )}
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2.5, gap: 1 }}>
        {done ? (
          <Button variant="contained" onClick={onClose}>
            Selesai
          </Button>
        ) : (
          <>
            <Button variant="text" color="secondary" onClick={onClose} disabled={busy}>
              Batal
            </Button>
            <Button variant="contained" color="warning" onClick={submit} disabled={busy} startIcon={busy ? <CircularProgress size={16} color="inherit" /> : <Key size={18} />}>
              {busy ? 'Memproses…' : 'Ya, reset password'}
            </Button>
          </>
        )}
      </DialogActions>
    </Dialog>
  );
}

/**
 * Kolom akun, profil, dan unit bisnis — dipakai halaman detail (ubah) dan tambah user.
 * `accountExtra`: elemen Grid tambahan di bagian Akun (mis. password pada tambah user).
 */
export function UserFields({ values, set, errors, readOnly = false, usertypeOptions, unitOptions, selectedUnits, usernameCheck, usernameHelper, usertypeLock = null, accountExtra = null }) {
  return (
    <>
      <Grid item xs={12}>
        <Typography variant="subtitle1">Akun</Typography>
      </Grid>
      <Grid item xs={12} md={4}>
        <TextField
          fullWidth
          label="Username"
          value={values.username}
          disabled={readOnly}
          onChange={(e) => set({ username: e.target.value })}
          error={Boolean(errors.username) || !usernameCheck.available}
          helperText={usernameHelper}
          inputProps={{ maxLength: 80, autoComplete: 'off' }}
        />
      </Grid>
      <Grid item xs={12} md={4}>
        <TextField
          fullWidth
          label="Email"
          type="email"
          value={values.email}
          disabled={readOnly}
          onChange={(e) => set({ email: e.target.value })}
          error={Boolean(errors.email)}
          helperText={errors.email || ' '}
          inputProps={{ maxLength: 254, autoComplete: 'off' }}
        />
      </Grid>
      <Grid item xs={12} md={4}>
        <Autocomplete
          options={usertypeOptions}
          value={values.usertype || null}
          disableClearable
          disabled={readOnly || Boolean(usertypeLock)}
          onChange={(_e, v) => set({ usertype: v || '' })}
          renderInput={(params) => (
            <TextField {...params} label="Usertype" error={Boolean(errors.usertype)} helperText={errors.usertype || usertypeLock || ' '} />
          )}
        />
      </Grid>

      {accountExtra}

      <Grid item xs={12}>
        <Divider />
      </Grid>
      <Grid item xs={12}>
        <Typography variant="subtitle1">Profil</Typography>
      </Grid>
      <Grid item xs={12} md={6}>
        <TextField
          fullWidth
          label="Nama lengkap"
          value={values.nama_lengkap}
          disabled={readOnly}
          onChange={(e) => set({ nama_lengkap: e.target.value })}
          error={Boolean(errors.nama_lengkap)}
          helperText={errors.nama_lengkap || ' '}
          inputProps={{ maxLength: 200 }}
        />
      </Grid>
      <Grid item xs={12} md={6}>
        <TextField select fullWidth label="Jenis kelamin" value={values.jenkel} disabled={readOnly} onChange={(e) => set({ jenkel: e.target.value })} error={Boolean(errors.jenkel)} helperText={errors.jenkel || ' '}>
          <MenuItem value="">Tidak diisi</MenuItem>
          {JENKEL_OPTIONS.map((o) => (
            <MenuItem key={o.value} value={o.value}>
              {o.label}
            </MenuItem>
          ))}
        </TextField>
      </Grid>
      <Grid item xs={12} md={6}>
        <TextField
          fullWidth
          label="Handphone"
          value={values.handphone}
          disabled={readOnly}
          onChange={(e) => set({ handphone: e.target.value })}
          error={Boolean(errors.handphone)}
          helperText={errors.handphone || ' '}
          inputProps={{ maxLength: 20, inputMode: 'tel' }}
        />
      </Grid>
      <Grid item xs={12} md={6}>
        <TextField
          fullWidth
          label="Telepon"
          value={values.telephone}
          disabled={readOnly}
          onChange={(e) => set({ telephone: e.target.value })}
          error={Boolean(errors.telephone)}
          helperText={errors.telephone || ' '}
          inputProps={{ maxLength: 20, inputMode: 'tel' }}
        />
      </Grid>
      <Grid item xs={12}>
        <TextField
          fullWidth
          multiline
          minRows={2}
          label="Alamat"
          value={values.alamat}
          disabled={readOnly}
          onChange={(e) => set({ alamat: e.target.value })}
          error={Boolean(errors.alamat)}
          helperText={errors.alamat || ' '}
          inputProps={{ maxLength: 200 }}
        />
      </Grid>

      <Grid item xs={12}>
        <Divider />
      </Grid>
      <Grid item xs={12}>
        <Typography variant="subtitle1">Unit bisnis</Typography>
        <Typography variant="caption" color="text.secondary">
          Menentukan data unit bisnis yang dapat diakses user.
        </Typography>
      </Grid>
      <Grid item xs={12}>
        <Autocomplete
          multiple
          disableCloseOnSelect
          options={unitOptions}
          value={selectedUnits}
          disabled={readOnly}
          isOptionEqualToValue={(o, v) => Number(o.id) === Number(v.id)}
          getOptionLabel={(o) => `${o.initial || o.kode || o.id} — ${o.name}`}
          onChange={(_e, list) => set({ bisnis_unit_ids: list.map((b) => Number(b.id)) })}
          renderTags={(list, getTagProps) =>
            list.map((b, index) => {
              const { key, ...tagProps } = getTagProps({ index });
              return <Chip key={key} size="small" label={`${b.initial || b.kode} — ${b.name}`} color={b.aktif === 'N' ? 'warning' : 'default'} {...tagProps} />;
            })
          }
          renderInput={(params) => (
            <TextField {...params} label="Unit bisnis" placeholder={selectedUnits.length ? '' : 'Pilih unit bisnis'} error={Boolean(errors.bisnis_unit_ids)} helperText={errors.bisnis_unit_ids || ' '} />
          )}
        />
      </Grid>
    </>
  );
}

function UserForm({ id }) {
  const { user, userLoading, userError, userMutate } = useUserDetail(id);
  const { meta } = useUserMeta();
  const { access } = useUserAccess();
  const [draft, setDraft] = useState(null);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [resetOpen, setResetOpen] = useState(false);

  const initial = useMemo(() => (user ? fromUser(user) : null), [user]);
  const values = draft || initial;
  const set = (patch) => {
    setDraft({ ...values, ...patch });
    setErrors((prev) => {
      const next = { ...prev };
      Object.keys(patch).forEach((k) => delete next[k]);
      return next;
    });
  };

  const usernameCheck = useUsernameCheck(values?.username || '', user?.username || '', user?.id);

  const lock = user?.lock || {};
  const canUpdate = Boolean(access?.can_update);
  const readOnly = !canUpdate || Boolean(lock.edit);
  const dirty = Boolean(draft) && JSON.stringify(draft) !== JSON.stringify(initial);

  // Unit nonaktif hanya ditampilkan bila sudah dimiliki user.
  const unitOptions = useMemo(
    () => (meta.bisnis_units || []).filter((b) => b.aktif !== 'N' || (values?.bisnis_unit_ids || []).includes(Number(b.id))),
    [meta.bisnis_units, values?.bisnis_unit_ids]
  );
  const selectedUnits = unitOptions.filter((b) => (values?.bisnis_unit_ids || []).includes(Number(b.id)));
  const usertypeOptions = useMemo(() => [...new Set([...(meta.usertypes || []), user?.usertype].filter(Boolean))], [meta.usertypes, user?.usertype]);

  const breadcrumbs = [{ title: 'Home', to: APP_DEFAULT_PATH }, { title: 'Users', to: USERS_PATH }, { title: user?.username || 'Detail' }];

  const validate = () => {
    const next = {};
    if (!values.username.trim()) next.username = 'Username wajib diisi';
    else if (!usernameCheck.available) next.username = usernameCheck.message || 'Username sudah dipakai user lain';
    if (!values.email.trim()) next.email = 'Email wajib diisi';
    if (!values.usertype) next.usertype = 'Usertype wajib dipilih';
    if (values.nama_lengkap.trim().length < 3) next.nama_lengkap = 'Nama lengkap minimal 3 karakter';
    if (!values.bisnis_unit_ids.length) next.bisnis_unit_ids = 'Pilih minimal satu unit bisnis';
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const submit = async (event) => {
    event.preventDefault();
    if (readOnly || !validate()) return;
    setSaving(true);
    try {
      await updateUser(id, { ...values, username: values.username.trim(), email: values.email.trim() });
      await Promise.all([userMutate(), globalMutate((key) => typeof key === 'string' && key.startsWith(`${USERS_KEY}/list`))]);
      setDraft(null);
      notify('success', 'Tersimpan', 'Data user diperbarui.');
    } catch (err) {
      setErrors(fieldErrors(err));
      notify('error', 'Gagal menyimpan', errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  if (userLoading) return <Typography>Memuat…</Typography>;
  if (userError || !user || !values) {
    return (
      <MainCard title={<BtnBack href={USERS_PATH} />}>
        <Typography color="error">{errorMessage(userError, 'User tidak ditemukan')}</Typography>
      </MainCard>
    );
  }

  const usernameHelper = errors.username || (usernameCheck.checking || usernameCheck.pending ? 'Memeriksa ketersediaan…' : usernameCheck.message || (values.username !== user.username ? 'Username tersedia' : ' '));

  return (
    <Fragment>
      <Breadcrumbs custom heading="Detail User" links={breadcrumbs} />
      <MainCard
        title={<BtnBack href={USERS_PATH} />}
        secondary={
          canUpdate ? (
            <Tooltip title={lock.reset_password || ''}>
              <span>
                <Button variant="outlined" color="warning" startIcon={<Key size={18} />} disabled={Boolean(lock.reset_password)} onClick={() => setResetOpen(true)}>
                  Reset Password
                </Button>
              </span>
            </Tooltip>
          ) : null
        }
      >
        <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap" useFlexGap sx={{ mb: 2.5 }}>
          <Typography variant="h4">{user.username}</Typography>
          <Chip size="small" variant="light" color={user.aktif === 'N' ? 'error' : 'success'} label={user.aktif === 'N' ? 'Nonaktif' : 'Aktif'} />
          <Typography variant="caption" color="text.secondary">
            #{user.id} · dibuat {fmtDate(user.created_at)} · diubah {fmtDate(user.updated_at)}
          </Typography>
        </Stack>
        {(user.karyawans || []).length ? (
          <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap" useFlexGap sx={{ mt: -1.5, mb: 2.5 }}>
            <Typography variant="body2" color="text.secondary">
              Karyawan terhubung:
            </Typography>
            {user.karyawans.map((k) => (
              <Chip
                key={k.id}
                size="small"
                variant="outlined"
                color={k.aktif === 'N' ? 'warning' : 'primary'}
                label={`${k.nik} — ${k.nama}${k.aktif === 'N' ? ' (nonaktif)' : ''}`}
              />
            ))}
          </Stack>
        ) : null}

        {access && !canUpdate ? <Alert severity="info" sx={{ mb: 3 }}>Anda hanya memiliki akses baca untuk data user.</Alert> : null}
        {canUpdate && lock.edit ? <Alert severity="info" sx={{ mb: 3 }}>{lock.edit}.</Alert> : null}

        <form noValidate onSubmit={submit}>
          <Grid container spacing={2.5}>
            <UserFields
              values={values}
              set={set}
              errors={errors}
              readOnly={readOnly}
              usertypeOptions={usertypeOptions}
              unitOptions={unitOptions}
              selectedUnits={selectedUnits}
              usernameCheck={usernameCheck}
              usernameHelper={usernameHelper}
              usertypeLock={lock.usertype}
            />

            <Grid item xs={12}>
              <CardActions sx={{ px: 0 }}>
                <Button component={Link} href={USERS_PATH} variant="outlined" color="secondary">
                  Kembali
                </Button>
                {!readOnly ? (
                  <>
                    <Button variant="text" color="secondary" disabled={!dirty || saving} onClick={() => { setDraft(null); setErrors({}); }}>
                      Batalkan perubahan
                    </Button>
                    <Button type="submit" variant="contained" startIcon={<Send2 />} disabled={saving || !dirty || usernameCheck.checking || usernameCheck.pending}>
                      {saving ? 'Menyimpan…' : 'Simpan perubahan'}
                    </Button>
                  </>
                ) : null}
              </CardActions>
            </Grid>
          </Grid>
        </form>
      </MainCard>

      <ResetPasswordDialog open={resetOpen} user={user} defaultPassword={meta.default_reset_password || 'mrt123'} onClose={() => setResetOpen(false)} />
    </Fragment>
  );
}

export function UserDetailScreen() {
  const { id } = useParams();
  return <UserForm id={id} />;
}
