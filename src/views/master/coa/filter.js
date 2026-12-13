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
import { MAPPING_FILTERS } from 'api/master-coa';

import { Add, Book1, Building3, Category, SearchNormal1, TickCircle } from 'iconsax-react';

const mappingOptions = MAPPING_FILTERS.filter((f) => f.key).map((f) => ({ key: f.key, teks: f.label }));
const aktifOptions = [
  { key: 'N', teks: 'Nonaktif' },
  { key: 'ALL', teks: 'Semua (aktif & nonaktif)' }
];

/** Filter Master › Coa — drawer kanan, mengikuti pola filter master lain (mis. Akun Bank/Kas). */
export default function FilterCoa({ count, open, onClose, data, setData, onReset, tipes = [], anchor = 'right' }) {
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

  const tipeOptions = tipes.map((t) => ({ key: String(t.id), teks: `${t.kode} — ${t.name}` }));

  return (
    <div>
      <SwipeableDrawer anchor={anchor} onClose={onClose} onOpen={() => {}} open={open}>
        <Stack p={1} sx={{ maxWidth: anchor == 'right' ? '400px' : '100vw' }}>
          <MainCard content={true} title={<HeaderFilter count={count} onClose={onClose} />}>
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
                  label="Kode / Nama / Akun mkgkeu"
                  name="search-coa"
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
                <SelectForm
                  label="Tipe Akun"
                  name="coa_tipe"
                  placeholder="Semua tipe"
                  value={data?.coa_tipe || ''}
                  array={tipeOptions}
                  onChange={(e) => setField('coa_tipe', e.target.value)}
                  startAdornment={<Category size={20} />}
                />
              </Grid>
              <Grid item xs={12}>
                <SelectForm
                  label="Status Pemetaan mkgkeu"
                  name="mapping"
                  placeholder="Semua status"
                  value={data?.mapping || ''}
                  array={mappingOptions}
                  onChange={(e) => setField('mapping', e.target.value)}
                  startAdornment={<Book1 size={20} />}
                />
              </Grid>
              <Grid item xs={12}>
                <SelectForm
                  label="Status COA"
                  name="aktif"
                  placeholder="Aktif"
                  value={data?.aktif === 'Y' ? '' : data?.aktif || ''}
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
        <Typography variant="body">Filter Coa</Typography>
        <Typography variant="caption">count {count} data effected</Typography>
      </Stack>
      <IconButton color="error" onClick={onClose}>
        <Add style={{ transform: 'rotate(45deg)' }} />
      </IconButton>
    </Stack>
  );
}
