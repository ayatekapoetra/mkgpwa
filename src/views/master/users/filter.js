'use client';

import { useEffect, useState } from 'react';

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

import { Add, Building3, Profile2User, SearchNormal1, TickCircle } from 'iconsax-react';

const aktifOptions = [
  { key: 'Y', teks: 'Aktif' },
  { key: 'N', teks: 'Nonaktif' }
];

/** Filter Master › Users — drawer kanan, mengikuti pola filter master lain. */
export default function FilterUsers({ count, open, onClose, data, setData, onReset, usertypes = [], anchor = 'right' }) {
  const [localSearch, setLocalSearch] = useState(data?.search || '');
  const debouncedSearch = useDebouncedValue(localSearch, 350);

  useEffect(() => {
    if ((data?.search || '') !== localSearch) setLocalSearch(data?.search || '');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data?.search]);

  useEffect(() => {
    setData((prev) => ((prev?.search || '') === debouncedSearch ? prev : { ...prev, search: debouncedSearch, page: 1 }));
  }, [debouncedSearch, setData]);

  const setField = (name, value) => setData((prev) => ({ ...prev, [name]: value, page: 1 }));

  const onResetFilterHandle = () => {
    setLocalSearch('');
    if (onReset) onReset();
  };

  return (
    <div>
      <SwipeableDrawer anchor={anchor} onClose={onClose} onOpen={() => {}} open={open}>
        <Stack p={1} sx={{ maxWidth: anchor == 'right' ? '400px' : '100vw' }}>
          <MainCard content={true} title={<HeaderFilter count={count} onClose={onClose} />}>
            <Grid container spacing={2} alignItems="flex-start" justifyContent="flex-start">
              <Grid item xs={12}>
                <InputSearch
                  label="Username / Nama / Email / HP"
                  name="search-users"
                  size="medium"
                  type="text"
                  value={localSearch}
                  onChange={(e) => setLocalSearch(e.target.value)}
                  startAdornment={
                    <InputAdornment position="start">
                      <SearchNormal1 size={20} />
                    </InputAdornment>
                  }
                />
              </Grid>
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
                <SelectForm
                  label="Usertype"
                  name="usertype"
                  placeholder="Semua usertype"
                  value={data?.usertype || ''}
                  array={usertypes.map((u) => ({ key: u, teks: u }))}
                  onChange={(e) => setField('usertype', e.target.value)}
                  startAdornment={<Profile2User size={20} />}
                />
              </Grid>
              <Grid item xs={12}>
                <SelectForm
                  label="Status"
                  name="aktif"
                  placeholder="Semua status"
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

function HeaderFilter({ count = 0, onClose }) {
  return (
    <Stack direction="row" alignItems="center" justifyContent="space-between">
      <Stack>
        <Typography variant="body">Filter Users</Typography>
        <Typography variant="caption">count {count} data effected</Typography>
      </Stack>
      <IconButton color="error" onClick={onClose}>
        <Add style={{ transform: 'rotate(45deg)' }} />
      </IconButton>
    </Stack>
  );
}
