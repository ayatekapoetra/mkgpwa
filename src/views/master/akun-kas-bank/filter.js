'use client';

import { useState, useEffect } from 'react';

import Grid from '@mui/material/Grid';
import Stack from '@mui/material/Stack';
import Button from '@mui/material/Button';
import Typography from '@mui/material/Typography';
import IconButton from '@mui/material/IconButton';
import CardActions from '@mui/material/CardActions';
import SwipeableDrawer from '@mui/material/SwipeableDrawer';
import InputAdornment from '@mui/material/InputAdornment';

import MainCard from 'components/MainCard';
import InputSearch from 'components/InputSearch';
import SelectForm from 'components/SelectForm';
import OptionBisnisUnit from 'components/OptionBisnisUnit';
import useDebouncedValue from 'hooks/useDebouncedValue';
import { AKUN_TYPES } from 'api/akun-kas-bank';

import { Add, Building3, CardCoin, Hashtag, TickCircle, WalletMoney } from 'iconsax-react';

const mappingOptions = [
  { key: 'terisi', teks: 'Akun KEU sudah diisi' },
  { key: 'kosong', teks: 'Akun KEU belum diisi' }
];
const aktifOptions = [
  { key: 'Y', teks: 'Aktif' },
  { key: 'N', teks: 'Nonaktif' }
];

export default function FilterAkunKasBank({ type = 'bank', count, open, onClose, data, setData, onReset, anchor = 'right' }) {
  const cfg = AKUN_TYPES[type];
  const [localName, setLocalName] = useState(data?.name || '');
  const [localRekening, setLocalRekening] = useState(data?.rekening || '');

  const debouncedName = useDebouncedValue(localName, 350);
  const debouncedRekening = useDebouncedValue(localRekening, 350);

  useEffect(() => {
    if ((data?.name || '') !== localName) setLocalName(data?.name || '');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data?.name]);

  useEffect(() => {
    if ((data?.rekening || '') !== localRekening) setLocalRekening(data?.rekening || '');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data?.rekening]);

  useEffect(() => {
    setData((prev) => {
      if ((prev?.name || '') === debouncedName && (prev?.rekening || '') === debouncedRekening) return prev;
      return { ...prev, name: debouncedName, rekening: debouncedRekening, page: 1 };
    });
  }, [debouncedName, debouncedRekening, setData]);

  const setField = (name, value) => setData((prev) => ({ ...prev, [name]: value, page: 1 }));

  const onResetFilterHandle = () => {
    setLocalName('');
    setLocalRekening('');
    if (onReset) onReset();
  };

  return (
    <div>
      <SwipeableDrawer anchor={anchor} onClose={onClose} onOpen={() => {}} open={open}>
        <Stack p={1} sx={{ maxWidth: anchor == 'right' ? '400px' : '100vw' }}>
          <MainCard content={true} title={<HeaderFilter title={cfg.title} count={count} onClose={onClose} />}>
            <Grid container spacing={2} alignItems="flex-start" justifyContent="flex-start">
              <Grid item xs={12}>
                <OptionBisnisUnit
                  label="Unit Bisnis"
                  name="bisnis_id"
                  value={data?.bisnis_id || ''}
                  startAdornment={<Building3 size={20} />}
                  setFieldValue={setField}
                />
              </Grid>
              <Grid item xs={12}>
                <InputSearch
                  label={type === 'bank' ? 'Nama Bank' : 'Nama Kas'}
                  name={`nama-${type}`}
                  size="medium"
                  type="text"
                  value={localName}
                  onChange={(e) => setLocalName(e.target.value)}
                  startAdornment={
                    <InputAdornment position="start">
                      {type === 'bank' ? <CardCoin size={20} /> : <WalletMoney size={20} />}
                    </InputAdornment>
                  }
                />
              </Grid>
              {type === 'bank' ? (
                <Grid item xs={12}>
                  <InputSearch
                    label="No. Rekening"
                    name="rekening-bank"
                    size="medium"
                    type="text"
                    value={localRekening}
                    onChange={(e) => setLocalRekening(e.target.value)}
                    startAdornment={
                      <InputAdornment position="start">
                        <Hashtag size={20} />
                      </InputAdornment>
                    }
                  />
                </Grid>
              ) : null}
              <Grid item xs={12}>
                <SelectForm
                  label="Status Mapping KEU"
                  name="mapping"
                  placeholder="Semua"
                  value={data?.mapping || ''}
                  array={mappingOptions}
                  onChange={(e) => setField('mapping', e.target.value)}
                  startAdornment={<TickCircle size={20} />}
                />
              </Grid>
              <Grid item xs={12}>
                <SelectForm
                  label="Status Aktif"
                  name="aktif"
                  placeholder="Semua"
                  value={data?.aktif || ''}
                  array={aktifOptions}
                  onChange={(e) => setField('aktif', e.target.value)}
                  startAdornment={<TickCircle size={20} />}
                />
              </Grid>
            </Grid>
          </MainCard>
          <CardActions>
            <Button onClick={onResetFilterHandle} variant="dashed" color="secondary" fullWidth>
              Reset Filter
            </Button>
          </CardActions>
        </Stack>
      </SwipeableDrawer>
    </div>
  );
}

function HeaderFilter({ title, count = 0, onClose }) {
  return (
    <Stack direction="row" alignItems="center" justifyContent="space-between">
      <Stack>
        <Typography variant="body">Filter {title}</Typography>
        <Typography variant="caption">count {count} data effected</Typography>
      </Stack>
      <IconButton color="error" onClick={onClose}>
        <Add style={{ transform: 'rotate(45deg)' }} />
      </IconButton>
    </Stack>
  );
}
