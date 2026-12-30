'use client';

import { useEffect, useMemo, useState } from 'react';

import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Checkbox from '@mui/material/Checkbox';
import Chip from '@mui/material/Chip';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import FormControlLabel from '@mui/material/FormControlLabel';
import Grid from '@mui/material/Grid';
import LinearProgress from '@mui/material/LinearProgress';
import MenuItem from '@mui/material/MenuItem';
import Stack from '@mui/material/Stack';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import useMediaQuery from '@mui/material/useMediaQuery';
import { useTheme } from '@mui/material/styles';

import { openNotification } from 'api/notification';
import { fetchAddressOptions, fetchBranchBisnisOptions, fetchBranchUsers, saveBranch, saveBranchUsers, useBranchList } from 'api/fuel-management';
import FormDialog from './form-dialog';
import {
  EMPTY_BRANCH_FORM,
  branchErrorMessage,
  branchFieldErrors,
  branchToForm,
  branchToPayload,
  normalizeBisnisOptions,
  normalizeBranchRow,
  normalizeBranchUsers,
  validateBranchForm
} from '../branches/utils';

const notify = (color, message) => openNotification({ open: true, title: color, message, alert: { color } });

// Dialog tambah/ubah cabang. Awalan PO 4 digit; terkunci (read-only) bila sudah dipakai PO.
function BranchFormDialog({ row, onClose, onSaved }) {
  const edit = !!row;
  const b = edit ? normalizeBranchRow(row) : null;
  const [values, setValues] = useState(edit ? branchToForm(row) : EMPTY_BRANCH_FORM);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);
  const [addresses, setAddresses] = useState([]);
  const [addrError, setAddrError] = useState('');
  const [bisnis, setBisnis] = useState({ ready: false, list: [] });
  const locked = !!b?.locked;

  useEffect(() => {
    let alive = true;
    fetchAddressOptions()
      .then((rows) => alive && setAddresses(rows))
      .catch(() => alive && setAddrError('Gagal memuat daftar alamat kirim'));
    fetchBranchBisnisOptions()
      .then((rows) => alive && setBisnis(normalizeBisnisOptions(rows)))
      .catch(() => {}); // server lama: kolom bisnis tidak ditampilkan
    return () => {
      alive = false;
    };
  }, []);

  const set = (name, value) => {
    setValues((v) => ({ ...v, [name]: value }));
    setErrors((e) => {
      if (!e[name]) return e;
      const rest = { ...e };
      delete rest[name];
      return rest;
    });
  };

  const submit = async () => {
    const found = validateBranchForm(values);
    setErrors(found);
    setFormError('');
    if (Object.keys(found).length) return;
    setSaving(true);
    try {
      await saveBranch(edit ? b.id : null, branchToPayload(values, { locked, withBisnis: bisnis.ready }));
      notify('success', `Cabang ${values.nama.trim()} ${edit ? 'diperbarui' : 'ditambahkan'}.`);
      onSaved();
    } catch (err) {
      const fe = branchFieldErrors(err);
      if (Object.keys(fe).length) setErrors((e) => ({ ...e, ...fe }));
      setFormError(branchErrorMessage(err, 'Gagal menyimpan cabang'));
    } finally {
      setSaving(false);
    }
  };

  const field = (name, label, extra = {}) => (
    <TextField fullWidth size="small" label={label} value={values[name]} onChange={(e) => set(name, e.target.value)} error={!!errors[name]} helperText={errors[name] || ' '} {...extra} />
  );

  return (
    <FormDialog open maxWidth="sm" title={edit ? 'Ubah Cabang' : 'Tambah Cabang'} saving={saving} formError={formError} onClose={onClose} onSubmit={submit}>
      <Grid container spacing={1} sx={{ pt: 1 }}>
        <Grid item xs={12} sm={4}>
          {field('kode', 'Kode *', { autoFocus: true, inputProps: { maxLength: 10 } })}
        </Grid>
        <Grid item xs={12} sm={8}>
          {field('nama', 'Nama cabang *')}
        </Grid>
        <Grid item xs={12} sm={6}>
          {field('awalan_po', 'Awalan PO (4 digit, unik) *', {
            disabled: locked,
            inputProps: { inputMode: 'numeric', maxLength: 4 },
            helperText: errors.awalan_po || (locked ? 'Awalan PO dikunci karena sudah dipakai PO.' : 'Awalan PO dikunci setelah ada PO memakai awalan itu.')
          })}
        </Grid>
        <Grid item xs={12} sm={6}>
          <TextField
            select
            fullWidth
            size="small"
            label="Alamat kirim default"
            value={values.address_id}
            onChange={(e) => set('address_id', e.target.value)}
            error={!!errors.address_id || !!addrError}
            helperText={errors.address_id || addrError || ' '}
          >
            <MenuItem value="">(tanpa alamat default)</MenuItem>
            {addresses.map((a) => (
              <MenuItem key={a.id} value={String(a.id)}>
                {a.nama_lokasi}
              </MenuItem>
            ))}
          </TextField>
        </Grid>
        {bisnis.ready && (
          <Grid item xs={12}>
            <TextField
              select
              fullWidth
              size="small"
              label="PT pemilik solar"
              value={values.bisnis_id}
              onChange={(e) => set('bisnis_id', e.target.value)}
              error={!!errors.bisnis_id}
              helperText={errors.bisnis_id || 'Stok, utang, dan biaya solar cabang ini dicatat di buku PT ini. Terkunci setelah ada penerimaan yang dijurnal.'}
            >
              <MenuItem value="">(belum diisi)</MenuItem>
              {bisnis.list.map((x) => (
                <MenuItem key={x.id} value={String(x.id)}>
                  {x.nama}
                </MenuItem>
              ))}
            </TextField>
          </Grid>
        )}
        <Grid item xs={12}>
          <FormControlLabel control={<Checkbox checked={!!values.aktif} onChange={(e) => set('aktif', e.target.checked)} />} label="Aktif" />
        </Grid>
      </Grid>
    </FormDialog>
  );
}

// Dialog "User cabang": centang user yang boleh memilih cabang.
function BranchUsersDialog({ row, onClose, onSaved }) {
  const theme = useTheme();
  const fullScreen = useMediaQuery(theme.breakpoints.down('sm'));
  const b = normalizeBranchRow(row);
  const [users, setUsers] = useState(null);
  const [checked, setChecked] = useState({});
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const load = () => {
    setError('');
    fetchBranchUsers(b.id)
      .then((res) => {
        const list = normalizeBranchUsers(res);
        setUsers(list);
        setChecked(Object.fromEntries(list.map((u) => [u.id, u.checked])));
      })
      .catch((err) => setError(branchErrorMessage(err, 'Gagal memuat user cabang')));
  };
  useEffect(load, []); // eslint-disable-line react-hooks/exhaustive-deps

  const count = useMemo(() => Object.values(checked).filter(Boolean).length, [checked]);

  const save = async () => {
    if (saving) return;
    setSaving(true);
    setError('');
    try {
      await saveBranchUsers(b.id, Object.keys(checked).filter((k) => checked[k]));
      notify('success', `User cabang ${b.nama} disimpan.`);
      onSaved();
    } catch (err) {
      setError(branchErrorMessage(err, 'Gagal menyimpan user cabang'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open onClose={saving ? undefined : onClose} maxWidth="xs" fullWidth fullScreen={fullScreen} scroll="paper">
      <DialogTitle>{`User cabang ${b.nama}`}</DialogTitle>
      <DialogContent dividers>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
          Centang user yang boleh memilih cabang ini.
        </Typography>
        {!users && !error && <LinearProgress />}
        {error && (
          <Alert
            severity="error"
            sx={{ mb: 1 }}
            action={
              !users && (
                <Button color="inherit" size="small" onClick={load}>
                  Coba lagi
                </Button>
              )
            }
          >
            {error}
          </Alert>
        )}
        {users && (
          <Stack data-testid="branch-users">
            {!users.length && <Typography color="text.secondary">Belum ada user.</Typography>}
            {users.map((u) => (
              <FormControlLabel
                key={u.id}
                control={<Checkbox checked={!!checked[u.id]} onChange={(e) => setChecked((c) => ({ ...c, [u.id]: e.target.checked }))} />}
                label={
                  <span>
                    <b>{u.username}</b>
                    {u.role ? `: ${u.role}` : ''}
                    {u.all ? ' (semua cabang)' : ''}
                  </span>
                }
              />
            ))}
          </Stack>
        )}
        <Alert severity="info" sx={{ mt: 1.5 }}>
          Developer, administrator, superadmin otomatis bisa memilih semua cabang.
        </Alert>
      </DialogContent>
      <DialogActions sx={{ px: 3, py: 1.5 }}>
        <Typography variant="caption" color="text.secondary" sx={{ mr: 'auto' }}>
          {users ? `${count} user dicentang` : ''}
        </Typography>
        <Button onClick={onClose} disabled={saving}>
          Batal
        </Button>
        <Button variant="contained" onClick={save} disabled={saving || !users}>
          {saving ? 'Menyimpan…' : 'Simpan'}
        </Button>
      </DialogActions>
    </Dialog>
  );
}

// Master Fuel › tab Cabang (daftar cabang khusus Fuel).
export default function BranchTab({ access }) {
  const { list, loading, error, validating, mutate } = useBranchList({ status: 'semua', page: 1, perPage: 100 });
  const [form, setForm] = useState({ open: false, row: null });
  const [usersFor, setUsersFor] = useState(null);
  const rows = list.rows;
  const canInsert = !!access?.insert;
  const canUpdate = !!access?.update;
  const showBisnis = rows.some((x) => x.bisnis_id !== undefined);
  const cols = showBisnis ? 9 : 8;

  return (
    <Stack spacing={2} data-testid="master-branches">
      <Stack direction="row" alignItems="center">
        <Typography variant="body2" color="text.secondary">
          Daftar cabang khusus Fuel Management.
        </Typography>
        <Box sx={{ flexGrow: 1 }} />
        {canInsert && (
          <Button variant="contained" onClick={() => setForm({ open: true, row: null })} sx={{ whiteSpace: 'nowrap' }}>
            + Cabang
          </Button>
        )}
      </Stack>
      <TableContainer sx={{ border: 1, borderColor: 'divider', borderRadius: 1, overflowX: 'auto' }}>
        <Table size="small" sx={{ minWidth: 720 }}>
          <TableHead>
            <TableRow>
              <TableCell>Kode</TableCell>
              <TableCell>Nama cabang</TableCell>
              {showBisnis && <TableCell>PT pemilik solar</TableCell>}
              <TableCell>Awalan PO</TableCell>
              <TableCell>Alamat kirim default</TableCell>
              <TableCell align="right">Tangki</TableCell>
              <TableCell align="right">User</TableCell>
              <TableCell>Status</TableCell>
              <TableCell align="right">Aksi</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {loading && !rows.length && (
              <TableRow>
                <TableCell colSpan={cols}>
                  <LinearProgress />
                </TableCell>
              </TableRow>
            )}
            {error && !loading && (
              <TableRow>
                <TableCell colSpan={cols}>
                  <Alert severity="error" action={<Button color="inherit" size="small" onClick={() => mutate()}>Coba lagi</Button>}>
                    {branchErrorMessage(error, 'Gagal memuat data cabang')}
                  </Alert>
                </TableCell>
              </TableRow>
            )}
            {!loading && !error && !rows.length && (
              <TableRow>
                <TableCell colSpan={cols} align="center" sx={{ py: 5 }}>
                  <Typography color="text.secondary">Belum ada cabang{canInsert ? ' — klik + Cabang' : ''}</Typography>
                </TableCell>
              </TableRow>
            )}
            {rows.map((raw) => {
              const r = normalizeBranchRow(raw);
              return (
                <TableRow key={r.id} hover sx={{ '& td': { verticalAlign: 'top' } }}>
                  <TableCell sx={{ fontWeight: 700 }}>{r.kode}</TableCell>
                  <TableCell>{r.nama}</TableCell>
                  {showBisnis && <TableCell sx={{ color: r.bisnisNama ? undefined : 'warning.main' }}>{r.bisnisNama || 'Belum diisi'}</TableCell>}
                  <TableCell>{r.awalanPo}</TableCell>
                  <TableCell>{r.addressNama || '-'}</TableCell>
                  <TableCell align="right">{r.tangki}</TableCell>
                  <TableCell align="right">{r.user}</TableCell>
                  <TableCell>
                    <Chip size="small" color={r.aktif ? 'success' : 'default'} label={r.aktif ? 'Aktif' : 'Nonaktif'} variant="light" />
                  </TableCell>
                  <TableCell align="right" sx={{ whiteSpace: 'nowrap' }}>
                    {canUpdate && (
                      <>
                        <Button size="small" onClick={() => setForm({ open: true, row: raw })} aria-label={`Ubah ${r.nama}`}>
                          Ubah
                        </Button>
                        <Button size="small" onClick={() => setUsersFor(raw)} aria-label={`User ${r.nama}`}>
                          User
                        </Button>
                      </>
                    )}
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
        {validating && rows.length > 0 && <LinearProgress />}
      </TableContainer>
      <Typography variant="caption" color="text.secondary">
        Awalan PO dikunci setelah ada PO memakai awalan itu. Cabang yang sudah punya PO tidak dihapus, hanya dinonaktifkan.
      </Typography>

      {form.open && (
        <BranchFormDialog
          row={form.row}
          onClose={() => setForm({ open: false, row: null })}
          onSaved={() => {
            setForm({ open: false, row: null });
            mutate();
          }}
        />
      )}
      {usersFor && (
        <BranchUsersDialog
          row={usersFor}
          onClose={() => setUsersFor(null)}
          onSaved={() => {
            setUsersFor(null);
            mutate();
          }}
        />
      )}
    </Stack>
  );
}
