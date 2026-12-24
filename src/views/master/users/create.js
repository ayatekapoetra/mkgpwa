'use client';

import { Fragment, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { mutate as globalMutate } from 'swr';
import {
  Alert,
  Autocomplete,
  Box,
  Button,
  CardActions,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  Grid,
  IconButton,
  InputAdornment,
  Stack,
  TextField,
  Typography
} from '@mui/material';
import { Eye, EyeSlash, ProfileAdd, Profile2User, TickCircle } from 'iconsax-react';

import MainCard from 'components/MainCard';
import Breadcrumbs from 'components/@extended/Breadcrumbs';
import BtnBack from 'components/BtnBack';
import useDebouncedValue from 'hooks/useDebouncedValue';
import { APP_DEFAULT_PATH } from 'config';
import { openNotification } from 'api/notification';
import { USERS_KEY, USERS_PATH, createUser, errorMessage, fieldErrors, useKaryawanOptions, useUserAccess, useUserMeta } from 'api/master-users';

import { UserFields, useUsernameCheck } from './form';

const EMPTY = {
  username: '',
  email: '',
  password: '',
  usertype: '',
  nama_lengkap: '',
  handphone: '',
  telephone: '',
  alamat: '',
  jenkel: '',
  bisnis_unit_ids: [],
  karyawan_id: ''
};

const karyawanLabel = (k) => (k ? `${k.nik} — ${k.nama}` : '');
const karyawanInfo = (k) => [k?.section, k?.bisnis_initial, k?.cabang_nama].filter(Boolean).join(' · ');

const notify = (color, title, message) => openNotification({ open: true, title, message, alert: { color } });

function CreatedDialog({ created, onAgain, onDetail }) {
  return (
    <Dialog open={Boolean(created)} fullWidth maxWidth="xs" PaperProps={{ sx: { borderRadius: 3 } }}>
      <DialogTitle sx={{ display: 'flex', alignItems: 'center', gap: 1.25 }}>
        <Box sx={{ width: 40, height: 40, borderRadius: '50%', display: 'grid', placeItems: 'center', bgcolor: 'success.lighter', color: 'success.dark' }}>
          <TickCircle size={22} />
        </Box>
        <Box>
          <Typography variant="h5">User dibuat</Typography>
          <Typography variant="body2" color="text.secondary">
            {created?.username} · {created?.usertype}
          </Typography>
        </Box>
      </DialogTitle>
      <DialogContent>
        {(created?.karyawans || []).length ? (
          <Alert severity="info" sx={{ mb: 2, borderRadius: 2 }}>
            Terhubung ke karyawan {created.karyawans.map(karyawanLabel).join(', ')}.
          </Alert>
        ) : null}
        {created?.initial_password ? (
          <Stack spacing={1.5}>
            <Typography variant="body2">Password awal user ini:</Typography>
            <Box sx={{ px: 2, py: 1.25, borderRadius: 2, bgcolor: 'secondary.lighter', fontFamily: 'monospace', fontSize: '1.1rem', fontWeight: 700, textAlign: 'center' }}>
              {created.initial_password}
            </Box>
            <Typography variant="body2" color="text.secondary">
              Sampaikan ke user dan minta segera menggantinya lewat menu profil setelah login pertama.
            </Typography>
          </Stack>
        ) : (
          <Typography variant="body2">User dapat langsung login dengan username dan password yang Anda tentukan.</Typography>
        )}
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2.5, gap: 1 }}>
        <Button variant="text" color="secondary" onClick={onAgain}>
          Tambah user lain
        </Button>
        <Button variant="contained" onClick={onDetail}>
          Lihat detail
        </Button>
      </DialogActions>
    </Dialog>
  );
}

/** Master › Users › Tambah: akun (dengan password awal), profil, dan unit bisnis. */
export default function CreateUserScreen() {
  const router = useRouter();
  const { meta } = useUserMeta();
  const { access, accessLoading } = useUserAccess();
  const [values, setValues] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [created, setCreated] = useState(null);
  const [karyawan, setKaryawan] = useState(null);
  const [karyawanInput, setKaryawanInput] = useState('');
  const karyawanSearch = useDebouncedValue(karyawanInput, 350);

  const set = (patch) => {
    setValues((prev) => ({ ...prev, ...patch }));
    setErrors((prev) => {
      const next = { ...prev };
      Object.keys(patch).forEach((k) => delete next[k]);
      return next;
    });
  };

  const usernameCheck = useUsernameCheck(values.username, '', undefined);
  const canCreate = Boolean(access?.can_create);
  const defaultPassword = meta.default_reset_password || 'mrt123';

  // User baru hanya boleh diberi unit bisnis yang aktif.
  const unitOptions = useMemo(() => (meta.bisnis_units || []).filter((b) => b.aktif !== 'N'), [meta.bisnis_units]);
  const selectedUnits = unitOptions.filter((b) => values.bisnis_unit_ids.includes(Number(b.id)));
  const usertypeOptions = meta.usertypes || [];
  const { karyawans, karyawansLoading } = useKaryawanOptions(karyawan ? '' : karyawanSearch, canCreate);

  /** Hubungkan karyawan (opsional) dan isi kolom yang masih kosong dari data karyawan. */
  const pickKaryawan = (k) => {
    setKaryawan(k);
    if (!k) {
      set({ karyawan_id: '' });
      return;
    }
    const unitActive = unitOptions.some((b) => Number(b.id) === Number(k.bisnis_id));
    set({
      karyawan_id: k.id,
      username: values.username || k.nik || '',
      nama_lengkap: values.nama_lengkap || k.nama || '',
      jenkel: values.jenkel || (['m', 'f'].includes(k.jenkel) ? k.jenkel : ''),
      handphone: values.handphone || String(k.phone || '').replace(/[^\d+]/g, '').slice(0, 16),
      alamat: values.alamat || String(k.alamat || '').slice(0, 200),
      bisnis_unit_ids: values.bisnis_unit_ids.length ? values.bisnis_unit_ids : unitActive ? [Number(k.bisnis_id)] : []
    });
  };

  const validate = () => {
    const next = {};
    if (values.username.trim().length < 3) next.username = 'Username minimal 3 karakter';
    else if (!usernameCheck.available) next.username = usernameCheck.message || 'Username sudah dipakai user lain';
    if (!values.email.trim()) next.email = 'Email wajib diisi';
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email.trim())) next.email = 'Format email tidak valid';
    if (values.password && /\s/.test(values.password)) next.password = 'Password tidak boleh mengandung spasi';
    else if (values.password && values.password.length < 6) next.password = 'Password minimal 6 karakter';
    if (!values.usertype) next.usertype = 'Usertype wajib dipilih';
    if (values.nama_lengkap.trim().length < 3) next.nama_lengkap = 'Nama lengkap minimal 3 karakter';
    if (!values.bisnis_unit_ids.length) next.bisnis_unit_ids = 'Pilih minimal satu unit bisnis';
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const submit = async (event) => {
    event.preventDefault();
    if (!canCreate || !validate()) return;
    setSaving(true);
    try {
      const result = await createUser({ ...values, username: values.username.trim(), email: values.email.trim() });
      await globalMutate((key) => typeof key === 'string' && key.startsWith(`${USERS_KEY}/list`));
      setCreated(result);
    } catch (err) {
      setErrors(fieldErrors(err));
      notify('error', 'Gagal menambah user', errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const usernameHelper =
    errors.username || (usernameCheck.checking || usernameCheck.pending ? 'Memeriksa ketersediaan…' : usernameCheck.message || (values.username.trim() ? 'Username tersedia' : ' '));

  const breadcrumbs = [{ title: 'Home', to: APP_DEFAULT_PATH }, { title: 'Users', to: USERS_PATH }, { title: 'Tambah' }];

  return (
    <Fragment>
      <Breadcrumbs custom heading="Tambah User" links={breadcrumbs} />
      <MainCard title={<BtnBack href={USERS_PATH} />}>
        {accessLoading ? (
          <Typography>Memuat…</Typography>
        ) : !canCreate ? (
          <Alert severity="warning">Anda tidak memiliki akses menambah user. Minta admin mengaktifkan hak &quot;insert&quot; pada menu Users di Setting Akses Menu.</Alert>
        ) : (
          <form noValidate onSubmit={submit} autoComplete="off">
            <Grid container spacing={2.5}>
              <Grid item xs={12}>
                <Typography variant="subtitle1">Karyawan (opsional)</Typography>
                <Typography variant="caption" color="text.secondary">
                  Hubungkan user ke data Master Karyawan (mengisi mas_karyawans.user_id). Hanya karyawan aktif yang belum punya user.
                </Typography>
              </Grid>
              <Grid item xs={12} md={8}>
                <Autocomplete
                  options={karyawan ? [karyawan, ...karyawans.filter((k) => k.id !== karyawan.id)] : karyawans}
                  value={karyawan}
                  loading={karyawansLoading}
                  filterOptions={(options) => options}
                  isOptionEqualToValue={(o, v) => Number(o.id) === Number(v.id)}
                  getOptionLabel={karyawanLabel}
                  inputValue={karyawanInput}
                  onInputChange={(_e, v) => setKaryawanInput(v)}
                  onChange={(_e, k) => pickKaryawan(k)}
                  noOptionsText={karyawanSearch ? 'Karyawan tidak ditemukan / sudah punya user' : 'Tidak ada karyawan aktif tanpa user'}
                  renderOption={(props, k) => (
                    <Box component="li" {...props} key={k.id}>
                      <Box sx={{ minWidth: 0 }}>
                        <Typography variant="body2" noWrap>
                          {karyawanLabel(k)}
                        </Typography>
                        <Typography variant="caption" color="text.secondary" noWrap display="block">
                          {karyawanInfo(k) || '-'}
                        </Typography>
                      </Box>
                    </Box>
                  )}
                  renderInput={(params) => (
                    <TextField
                      {...params}
                      label="Karyawan"
                      placeholder="Cari NIK / nama / KTP karyawan"
                      error={Boolean(errors.karyawan_id)}
                      helperText={errors.karyawan_id || (karyawan ? `${karyawanInfo(karyawan)} — kolom yang kosong diisi dari data karyawan` : 'Kosongkan bila user tidak terkait karyawan')}
                      InputProps={{
                        ...params.InputProps,
                        startAdornment: (
                          <>
                            <InputAdornment position="start">
                              <Profile2User size={18} />
                            </InputAdornment>
                            {params.InputProps.startAdornment}
                          </>
                        )
                      }}
                    />
                  )}
                />
              </Grid>
              <Grid item xs={12}>
                <Divider />
              </Grid>

              <UserFields
                values={values}
                set={set}
                errors={errors}
                usertypeOptions={usertypeOptions}
                unitOptions={unitOptions}
                selectedUnits={selectedUnits}
                usernameCheck={usernameCheck}
                usernameHelper={usernameHelper}
                accountExtra={
                  <Grid item xs={12} md={4}>
                    <TextField
                      fullWidth
                      label="Password"
                      type={showPassword ? 'text' : 'password'}
                      value={values.password}
                      onChange={(e) => set({ password: e.target.value })}
                      error={Boolean(errors.password)}
                      helperText={errors.password || `Kosongkan untuk memakai password awal "${defaultPassword}"`}
                      inputProps={{ maxLength: 72, autoComplete: 'new-password' }}
                      InputProps={{
                        endAdornment: (
                          <InputAdornment position="end">
                            <IconButton size="small" onClick={() => setShowPassword((v) => !v)} aria-label={showPassword ? 'Sembunyikan password' : 'Tampilkan password'}>
                              {showPassword ? <EyeSlash size={18} /> : <Eye size={18} />}
                            </IconButton>
                          </InputAdornment>
                        )
                      }}
                    />
                  </Grid>
                }
              />

              <Grid item xs={12}>
                <CardActions sx={{ px: 0 }}>
                  <Button component={Link} href={USERS_PATH} variant="outlined" color="secondary">
                    Batal
                  </Button>
                  <Button
                    type="submit"
                    variant="contained"
                    startIcon={saving ? <CircularProgress size={16} color="inherit" /> : <ProfileAdd />}
                    disabled={saving || usernameCheck.checking || usernameCheck.pending}
                  >
                    {saving ? 'Menyimpan…' : 'Tambah User'}
                  </Button>
                </CardActions>
              </Grid>
            </Grid>
          </form>
        )}
      </MainCard>

      <CreatedDialog
        created={created}
        onAgain={() => {
          setCreated(null);
          setValues(EMPTY);
          setErrors({});
          setKaryawan(null);
          setKaryawanInput('');
        }}
        onDetail={() => router.push(`${USERS_PATH}/${created.id}`)}
      />
    </Fragment>
  );
}
