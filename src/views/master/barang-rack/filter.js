'use client';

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
import SelectSearch from 'components/SelectSearch';

import { Add, Code, Box, BoxTick, Timer1 } from 'iconsax-react';

import OptionGudangRack from './option-gudang';
import { ISI_OPTIONS, SO_OPTIONS } from './utils';

export default function FilterBarangRack({ count, open, onClose, data, setData, onReset, anchor = 'right' }) {
  const update = (patch) => setData((prev) => ({ ...prev, ...patch, page: 1 }));

  return (
    <div>
      <SwipeableDrawer anchor={anchor} onClose={onClose} onOpen={() => {}} open={open}>
        <Stack p={1} sx={{ maxWidth: anchor == 'right' ? '400px' : '100vw' }}>
          <MainCard content={true} title={<HeaderFilter count={count} onClose={onClose} />}>
            <Grid container spacing={2} alignItems="flex-start" justifyContent="flex-start">
              <Grid item xs={12}>
                <OptionGudangRack value={data.gudang_id} onChange={(gudang_id) => update({ gudang_id })} label="Gudang" />
              </Grid>
              <Grid item xs={12}>
                <InputSearch
                  label="Kode Rack"
                  size="medium"
                  type="text"
                  value={data.kode}
                  onChange={(e) => update({ kode: e.target.value })}
                  startAdornment={
                    <InputAdornment position="start">
                      <Code size={20} />
                    </InputAdornment>
                  }
                />
              </Grid>
              <Grid item xs={12}>
                <InputSearch
                  label="Nama Rack"
                  size="medium"
                  type="text"
                  value={data.nama}
                  onChange={(e) => update({ nama: e.target.value })}
                  startAdornment={
                    <InputAdornment position="start">
                      <Box size={20} />
                    </InputAdornment>
                  }
                />
              </Grid>
              <Grid item xs={12}>
                <SelectSearch
                  label="Isi Rack"
                  size="medium"
                  name="isi"
                  value={data.isi}
                  array={ISI_OPTIONS}
                  onChange={(e) => update({ isi: e.target.value })}
                  startAdornment={
                    <InputAdornment position="start">
                      <BoxTick size={20} />
                    </InputAdornment>
                  }
                />
              </Grid>
              <Grid item xs={12}>
                <SelectSearch
                  label="Status Stockopname"
                  size="medium"
                  name="so_status"
                  value={data.so_status}
                  array={SO_OPTIONS}
                  onChange={(e) => update({ so_status: e.target.value })}
                  startAdornment={
                    <InputAdornment position="start">
                      <Timer1 size={20} />
                    </InputAdornment>
                  }
                />
              </Grid>
              <Grid item xs={12}>
                <SelectSearch
                  label="Kode Duplikat"
                  size="medium"
                  name="duplikat"
                  value={data.duplikat}
                  array={[{ key: 'Y', teks: 'Hanya kode duplikat' }]}
                  onChange={(e) => update({ duplikat: e.target.value })}
                />
              </Grid>
            </Grid>
          </MainCard>
          <CardActions>
            <Button onClick={onReset} variant="dashed" color="secondary" fullWidth>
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
        <Typography variant="body">Filter Rack Barang</Typography>
        <Typography variant="caption">count {count} data effected</Typography>
      </Stack>
      <IconButton color="error" onClick={onClose}>
        <Add style={{ transform: 'rotate(45deg)' }} />
      </IconButton>
    </Stack>
  );
}
