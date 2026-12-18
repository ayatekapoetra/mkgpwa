"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  Alert, Box, Button, Checkbox, CircularProgress, Dialog, DialogActions, DialogContent, DialogTitle, Divider, FormControlLabel,
  Grid, IconButton, MenuItem, Radio, Stack, Tab, Tabs, TextField, Typography
} from "@mui/material";
import { Add, Send2, Trash } from "iconsax-react";

import Breadcrumbs from "components/@extended/Breadcrumbs";
import MainCard from "components/MainCard";
import BtnBack from "components/BtnBack";
import OptionSysOption from "components/OptionSysOption";
import { APP_DEFAULT_PATH } from "config";
import { openNotification } from "api/notification";
import { deactivateMitraBisnis, saveMitraBisnis, useMitraBisnisAccess, useMitraBisnisDetail, useMitraEquipments } from "api/mitra-bisnis";
import { usePublicBisnis } from "api/bisnis-unit";

const EMPTY = {
  nama: "", initial: "", jenis: "BADAN", is_internal: "N", is_pemilik_alat: "Y", is_kreditur_lain: "N",
  npwp: "", nik: "", nama_npwp: "", is_pkp: "N", alamat: "", kota: "", email: "", phone: "", namacp: "", phonecp: "",
  top_hari: 30, pph_default: "NONE", catatan: "", rekening: [], bisnis_unit_id: ""
};

const digits = (v) => String(v || "").replace(/\D+/g, "");

/** Validasi klien (server tetap memvalidasi ulang) — PRD FR-M01. */
export function validateMitra(v) {
  const e = {};
  if (!String(v.nama || "").trim()) e.nama = "Nama wajib diisi";
  if (v.is_pemilik_alat !== "Y" && v.is_kreditur_lain !== "Y") e.kategori = "Pilih minimal satu kategori";
  if (v.is_internal === "Y" && !v.bisnis_unit_id) e.bisnis_unit_id = "Pilih entitas group untuk mitra internal";
  if (v.npwp && !/^\d{15,16}$/.test(digits(v.npwp))) e.npwp = "NPWP 15/16 digit angka";
  if (v.nik && !/^\d{16}$/.test(digits(v.nik))) e.nik = "NIK 16 digit angka";
  if (v.is_pkp === "Y" && !v.npwp) e.npwp = "NPWP wajib untuk PKP";
  if (v.jenis === "PERSEORANGAN" && !v.npwp && !v.nik) e.nik = "NIK wajib untuk perseorangan tanpa NPWP";
  const top = Number(v.top_hari);
  if (!Number.isInteger(top) || top < 0 || top > 365) e.top_hari = "TOP 0–365 hari";
  if (v.rekening.length && v.rekening.filter((r) => r.is_default === "Y").length !== 1) e.rekening = "Tandai tepat satu rekening utama";
  if (v.rekening.some((r) => !r.nm_bank || !r.no_rekening || !r.an)) e.rekening = "Bank, nomor rekening, dan atas nama wajib diisi";
  return e;
}

function UnitsTab({ id }) {
  const { rows, loading } = useMitraEquipments(id, { aktif: "Y" });
  if (loading) return <CircularProgress size={24} />;
  if (!rows.length) return <Typography color="text.secondary">Belum ada unit terdaftar untuk mitra ini.</Typography>;
  return (
    <Box component="table" sx={{ width: "100%", borderCollapse: "collapse", fontSize: 13, "& td, & th": { p: 1, borderBottom: "1px solid", borderColor: "divider", textAlign: "left" } }}>
      <thead><tr><th>Kode</th><th>Nama</th><th>Kategori</th><th>Group</th><th>Bisnis</th></tr></thead>
      <tbody>
        {rows.map((r) => (
          <tr key={r.partner_equipment_id}>
            <td>{r.kode}</td><td>{r.nama}</td><td>{r.kategori}</td>
            <td>{r.group === "external" ? "Eksternal" : r.group}</td><td>{r.bisnis_id || "—"}</td>
          </tr>
        ))}
      </tbody>
    </Box>
  );
}

/** Form tambah/ubah Mitra Bisnis. `id` kosong = tambah. */
export default function MitraBisnisForm({ id = null }) {
  const router = useRouter();
  const { permissions } = useMitraBisnisAccess();
  const { mitra, loading } = useMitraBisnisDetail(id);
  const { bisnisUnit: bisnisUnits } = usePublicBisnis();
  const [values, setValues] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [tab, setTab] = useState(0);
  const [confirmOff, setConfirmOff] = useState(false);

  useEffect(() => {
    if (!mitra) return;
    setValues({
      ...EMPTY,
      ...Object.fromEntries(Object.keys(EMPTY).map((k) => [k, mitra[k] ?? EMPTY[k]])),
      rekening: (mitra.rekening || []).map((r) => ({ id: r.id, nm_bank: r.nm_bank, no_rekening: r.no_rekening, an: r.an, is_default: r.is_default }))
    });
  }, [mitra]);

  const editable = id ? permissions.can_update : permissions.can_create;
  const set = (key) => (e) => setValues((prev) => ({ ...prev, [key]: e.target.value }));
  const setFlag = (key) => (e) => setValues((prev) => ({ ...prev, [key]: e.target.checked ? "Y" : "N" }));
  const setRek = (index, key, value) => setValues((prev) => ({ ...prev, rekening: prev.rekening.map((r, i) => (i === index ? { ...r, [key]: value } : r)) }));
  const title = useMemo(() => (id ? `Mitra ${mitra?.kode || ""}` : "Tambah Mitra Bisnis"), [id, mitra]);

  const submit = async () => {
    const e = validateMitra(values);
    setErrors(e);
    if (Object.keys(e).length) return;
    setSaving(true);
    try {
      const saved = await saveMitraBisnis(id, { ...values, npwp: digits(values.npwp) || null, nik: digits(values.nik) || null, top_hari: Number(values.top_hari) });
      openNotification({ open: true, title: "Berhasil", message: `Mitra ${saved?.kode || ""} tersimpan`, alert: { color: "success" } });
      router.push(`/mitra-bisnis/${saved?.id || id}`);
    } catch (err) {
      openNotification({ open: true, title: "Gagal", message: err.message, alert: { color: "error" } });
    } finally {
      setSaving(false);
    }
  };

  const deactivate = async () => {
    try {
      await deactivateMitraBisnis(id);
      openNotification({ open: true, title: "Berhasil", message: "Mitra dinonaktifkan", alert: { color: "success" } });
      router.push("/mitra-bisnis");
    } catch (err) {
      openNotification({ open: true, title: "Gagal", message: err.message, alert: { color: "error" } });
    } finally {
      setConfirmOff(false);
    }
  };

  if (id && loading) return <Box py={6} display="flex" justifyContent="center"><CircularProgress size={28} /></Box>;

  const field = (key, label, props = {}) => (
    <TextField fullWidth size="small" label={label} value={values[key] ?? ""} onChange={set(key)} error={Boolean(errors[key])} helperText={errors[key] || props.helperText} disabled={!editable} {...props} />
  );

  return (
    <>
      <Breadcrumbs custom heading={title} links={[{ title: "Home", to: APP_DEFAULT_PATH }, { title: "Mitra Bisnis", to: "/mitra-bisnis" }, { title: id ? "Detail" : "Tambah" }]} />
      <MainCard title={<BtnBack href="/mitra-bisnis" />}>
        {id ? (
          <Tabs value={tab} onChange={(_, v) => setTab(v)} sx={{ mb: 2 }}>
            <Tab label="Data mitra" />
            <Tab label="Unit dimiliki" />
          </Tabs>
        ) : null}

        {tab === 1 && id ? (
          <UnitsTab id={id} />
        ) : (
          <Stack spacing={3}>
            {mitra?.is_internal === "Y" ? <Alert severity="warning">Mitra ini ditandai perusahaan group (internal) dan tidak dapat dipakai di invoice eksternal.</Alert> : null}
            <Grid container spacing={2}>
              <Grid item xs={12} md={6}>{field("nama", "Nama mitra *")}</Grid>
              <Grid item xs={6} md={2}>{field("initial", "Singkatan")}</Grid>
              <Grid item xs={6} md={2}>
                <TextField select fullWidth size="small" label="Jenis *" value={values.jenis} onChange={set("jenis")} disabled={!editable}>
                  <MenuItem value="BADAN">Badan</MenuItem>
                  <MenuItem value="PERSEORANGAN">Perseorangan</MenuItem>
                </TextField>
              </Grid>
              <Grid item xs={12} md={2}>{field("kode", "Kode", { value: mitra?.kode || "otomatis", disabled: true })}</Grid>

              <Grid item xs={12}>
                <Stack direction={{ xs: "column", md: "row" }} spacing={2}>
                  <FormControlLabel control={<Checkbox checked={values.is_pemilik_alat === "Y"} onChange={setFlag("is_pemilik_alat")} disabled={!editable} />} label="Pemilik alat (unit sewa)" />
                  <FormControlLabel control={<Checkbox checked={values.is_kreditur_lain === "Y"} onChange={setFlag("is_kreditur_lain")} disabled={!editable} />} label="Kreditur lain" />
                  <FormControlLabel control={<Checkbox checked={values.is_internal === "Y"} onChange={setFlag("is_internal")} disabled={!editable} />} label="Perusahaan group (internal)" />
                </Stack>
                {errors.kategori ? <Typography variant="caption" color="error">{errors.kategori}</Typography> : null}
                {values.is_internal === "Y" ? (
                  <Box sx={{ mt: 1.5, maxWidth: 420 }}>
                    {/* Mitra internal = salah satu entitas group; invoice tidak boleh ke entitas ini sendiri. */}
                    <TextField select fullWidth size="small" label="Entitas group *" value={values.bisnis_unit_id ? String(values.bisnis_unit_id) : ""}
                      onChange={set("bisnis_unit_id")} disabled={!editable} error={Boolean(errors.bisnis_unit_id)}
                      helperText={errors.bisnis_unit_id || "Mitra ini tidak dapat menagih entitasnya sendiri; ke PT lain dicatat sebagai hutang mitra biasa."}>
                      {(bisnisUnits || []).map((b) => <MenuItem key={b.id} value={String(b.id)}>{b.initial || b.kode} — {b.name}</MenuItem>)}
                    </TextField>
                  </Box>
                ) : null}
              </Grid>

              <Grid item xs={12}><Divider textAlign="left"><Typography variant="subtitle2">Identitas pajak</Typography></Divider></Grid>
              <Grid item xs={12} md={3}>{field("npwp", "NPWP (15/16 digit)")}</Grid>
              <Grid item xs={12} md={3}>{field("nik", "NIK (16 digit)")}</Grid>
              <Grid item xs={12} md={4}>{field("nama_npwp", "Nama sesuai NPWP/KTP")}</Grid>
              <Grid item xs={12} md={2}>
                <TextField select fullWidth size="small" label="PKP" value={values.is_pkp} onChange={set("is_pkp")} disabled={!editable}>
                  <MenuItem value="N">Tidak</MenuItem>
                  <MenuItem value="Y">Ya (boleh menagih PPN)</MenuItem>
                </TextField>
              </Grid>
              <Grid item xs={12} md={3}>
                <TextField select fullWidth size="small" label="PPh default" value={values.pph_default} onChange={set("pph_default")} disabled={!editable}>
                  <MenuItem value="NONE">Tanpa PPh</MenuItem>
                  <MenuItem value="PPH23">PPh 23</MenuItem>
                  <MenuItem value="PPH4_2">PPh 4(2)</MenuItem>
                  <MenuItem value="PPH21">PPh 21 (perseorangan)</MenuItem>
                </TextField>
              </Grid>
              <Grid item xs={12} md={3}>{field("top_hari", "TOP (hari) *", { type: "number" })}</Grid>
              {!values.npwp && !(values.jenis === "PERSEORANGAN" && values.nik) ? (
                <Grid item xs={12} md={6}><Alert severity="info" sx={{ py: 0 }}>Tanpa NPWP: PPh 23 dipotong 4%.</Alert></Grid>
              ) : null}

              <Grid item xs={12}><Divider textAlign="left"><Typography variant="subtitle2">Kontak</Typography></Divider></Grid>
              <Grid item xs={12} md={6}>{field("alamat", "Alamat")}</Grid>
              <Grid item xs={12} md={3}>{field("kota", "Kota")}</Grid>
              <Grid item xs={12} md={3}>{field("email", "Email")}</Grid>
              <Grid item xs={12} md={3}>{field("phone", "Telepon")}</Grid>
              <Grid item xs={12} md={3}>{field("namacp", "Nama kontak")}</Grid>
              <Grid item xs={12} md={3}>{field("phonecp", "Telepon/WA kontak")}</Grid>
              <Grid item xs={12}>{field("catatan", "Catatan", { multiline: true, minRows: 2 })}</Grid>

              <Grid item xs={12}>
                <Divider textAlign="left"><Typography variant="subtitle2">Rekening bank</Typography></Divider>
                {errors.rekening ? <Alert severity="error" sx={{ mt: 1 }}>{errors.rekening}</Alert> : null}
                <Stack spacing={1} mt={1}>
                  {values.rekening.map((r, i) => (
                    <Stack key={r.id || `new-${i}`} direction={{ xs: "column", md: "row" }} spacing={1} alignItems="center">
                      <Box sx={{ width: { xs: "100%", md: 260 } }}>
                        {/* Sama dengan rekening pemasok: pilihan bank dari sys options group "bank". */}
                        <OptionSysOption
                          label="Nama Bank"
                          group="bank"
                          size="small"
                          name={`rekening[${i}].nm_bank`}
                          value={r.nm_bank}
                          disabled={!editable}
                          setFieldValue={(_, value) => setRek(i, "nm_bank", value)}
                        />
                      </Box>
                      <TextField size="small" label="No rekening" value={r.no_rekening} onChange={(e) => setRek(i, "no_rekening", e.target.value)} disabled={!editable} sx={{ width: { xs: "100%", md: 260 } }} />
                      <TextField size="small" label="Atas nama" value={r.an} onChange={(e) => setRek(i, "an", e.target.value)} disabled={!editable} sx={{ flex: 1 }} />
                      <FormControlLabel
                        control={<Radio checked={r.is_default === "Y"} onChange={() => setValues((prev) => ({ ...prev, rekening: prev.rekening.map((x, j) => ({ ...x, is_default: j === i ? "Y" : "N" })) }))} disabled={!editable} />}
                        label="Utama"
                      />
                      {editable ? (
                        <IconButton color="error" onClick={() => setValues((prev) => ({ ...prev, rekening: prev.rekening.filter((_, j) => j !== i) }))}><Trash size={18} /></IconButton>
                      ) : null}
                    </Stack>
                  ))}
                  {editable ? (
                    <Box>
                      <Button size="small" startIcon={<Add />} onClick={() => setValues((prev) => ({ ...prev, rekening: [...prev.rekening, { id: null, nm_bank: "", no_rekening: "", an: prev.nama_npwp || prev.nama, is_default: prev.rekening.length ? "N" : "Y" }] }))}>
                        Tambah rekening
                      </Button>
                    </Box>
                  ) : null}
                </Stack>
              </Grid>
            </Grid>

            <Stack direction="row" spacing={1.5} justifyContent="flex-end">
              <Button component={Link} href="/mitra-bisnis" variant="outlined" color="secondary">Kembali</Button>
              {id && permissions.can_deactivate && mitra?.aktif === "Y" ? (
                <Button variant="outlined" color="error" startIcon={<Trash />} onClick={() => setConfirmOff(true)}>Nonaktifkan</Button>
              ) : null}
              {editable ? (
                <Button variant="contained" startIcon={<Send2 />} onClick={submit} disabled={saving}>{saving ? "Menyimpan…" : "Simpan"}</Button>
              ) : null}
            </Stack>
          </Stack>
        )}
      </MainCard>

      <Dialog open={confirmOff} onClose={() => setConfirmOff(false)}>
        <DialogTitle>Nonaktifkan mitra?</DialogTitle>
        <DialogContent>
          <Typography>Mitra {mitra?.nama} tidak akan muncul di pilihan invoice dan pembayaran. Ditolak bila masih ada invoice menunggu persetujuan atau hutang belum lunas.</Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setConfirmOff(false)}>Batal</Button>
          <Button color="error" onClick={deactivate}>Nonaktifkan</Button>
        </DialogActions>
      </Dialog>
    </>
  );
}
