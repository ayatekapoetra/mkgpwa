"use client";

import Grid from "@mui/material/Grid";
import Stack from "@mui/material/Stack";
import Button from "@mui/material/Button";
import Typography from "@mui/material/Typography";
import IconButton from "@mui/material/IconButton";
import CardActions from "@mui/material/CardActions";
import SwipeableDrawer from "@mui/material/SwipeableDrawer";
import InputAdornment from "@mui/material/InputAdornment";

import MainCard from "components/MainCard";

import { Add, User } from "iconsax-react";
import InputSearch from "components/InputSearch";
import TextField from "@mui/material/TextField";
import MenuItem from "@mui/material/MenuItem";
import { PEMASOK_KATEGORI } from "./kategori";

export default function FilterPemasok({ count, open, onClose, data, setData, onReset, anchor = "right" }) {
  const onResetFilterHandle = () => {
    if (onReset) {
      onReset();
    } else {
      setData({
        page: 1,
        perPages: 25,
        nama_pemasok: "",
        kode: "",
        kategori: "",
      });
    }
  };

  return (
    <div>
      <SwipeableDrawer anchor={anchor} onClose={onClose} open={open}>
        <Stack p={1} sx={{ maxWidth: anchor == "right" ? "400px" : "100vw" }}>
          <MainCard content={true} title={<HeaderFilter count={count} onClose={onClose} />}>
            <Grid container spacing={2} alignItems="flex-start" justifyContent="flex-start">
              <Grid item xs={12} sm={12} lg={12}>
                <InputSearch
                  label="Nama Pemasok"
                  size="medium"
                  type="text"
                  value={data["nama_pemasok"]}
                  onChange={(e) => setData({ ...data, nama_pemasok: e.target.value })}
                  startAdornment={
                    <InputAdornment position="start">
                      <User size={20} />
                    </InputAdornment>
                  }
                />
              </Grid>
              <Grid item xs={12} sm={12} lg={12}>
                <InputSearch
                  label="Kode"
                  size="medium"
                  type="text"
                  value={data["kode"] || ""}
                  onChange={(e) => setData({ ...data, kode: e.target.value })}
                  startAdornment={
                    <InputAdornment position="start">
                      <User size={20} />
                    </InputAdornment>
                  }
                />
              </Grid>
              <Grid item xs={12} sm={12} lg={12}>
                <TextField
                  select
                  fullWidth
                  label="Kategori"
                  value={data["kategori"] || ""}
                  onChange={(e) => setData({ ...data, page: 1, kategori: e.target.value })}
                >
                  <MenuItem value="">Semua kategori</MenuItem>
                  {PEMASOK_KATEGORI.map((k) => (
                    <MenuItem key={k.key} value={k.key}>{k.label} — akun hutang {k.akun.kode}</MenuItem>
                  ))}
                </TextField>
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
        <Typography variant="body">Filter Pemasok</Typography>
        <Typography variant="caption">count {count} data effected</Typography>
      </Stack>
      <IconButton color="error" onClick={onClose}>
        <Add style={{ transform: "rotate(45deg)" }} />
      </IconButton>
    </Stack>
  );
}
