"use client";

import { useSession } from "next-auth/react";
import { Formik, Form } from "formik";
import * as Yup from "yup";

import { Alert, Button, CircularProgress, Grid, MenuItem, Stack, TextField } from "@mui/material";
import { TickCircle } from "iconsax-react";

import MainCard from "components/MainCard";
import { openNotification } from "api/notification";
import { profileError, saveMyProfile } from "api/profile";

const PHONE_RE = /^\+?[0-9][0-9\s-]*$/;

// sama dengan backend: spasi & tanda - dibuang sebelum disimpan, sisa maksimal 16 karakter
const phone = () =>
  Yup.string()
    .trim()
    .matches(PHONE_RE, { message: "Hanya boleh angka, spasi, tanda - dan awalan +", excludeEmptyString: true })
    .test("len", "Maksimal 16 digit", (v) => !v || v.replace(/[\s-]/g, "").length <= 16);

const schema = Yup.object({
  nama_lengkap: Yup.string().trim().required("Nama lengkap wajib diisi").min(3, "Nama lengkap minimal 3 karakter").max(200, "Maksimal 200 karakter"),
  handphone: phone(),
  telephone: phone(),
  alamat: Yup.string().trim().max(200, "Maksimal 200 karakter"),
  jenkel: Yup.string().oneOf(["", "m", "f"]),
});

const notify = (color, message) => openNotification({ open: true, title: color === "success" ? "Berhasil" : "Gagal", message, alert: { color } });

export default function ProfileForm({ data }) {
  const { update } = useSession();
  const initialValues = {
    nama_lengkap: data?.profile?.nama_lengkap || "",
    handphone: data?.profile?.handphone || "",
    telephone: data?.profile?.telephone || "",
    alamat: data?.profile?.alamat || "",
    jenkel: data?.profile?.jenkel || "",
  };

  const handleSubmit = async (values, { setErrors, setStatus, setSubmitting, resetForm }) => {
    setStatus(null);
    try {
      const res = await saveMyProfile(values);
      resetForm({ values: { ...initialValues, ...res.rows.profile } });
      try {
        await update({ name: res.rows.profile.nama_lengkap });
      } catch (e) {
        // sesi gagal diperbarui tidak membatalkan penyimpanan
      }
      notify("success", res.message || "Profil berhasil disimpan");
    } catch (error) {
      const { message, fields } = profileError(error, "Gagal menyimpan profil");
      setErrors(fields);
      setStatus(message);
      notify("error", message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <MainCard title="Data Profil">
      <Formik enableReinitialize initialValues={initialValues} validationSchema={schema} onSubmit={handleSubmit}>
        {({ values, errors, touched, handleChange, handleBlur, isSubmitting, dirty, status }) => {
          const field = (name, label, props = {}) => (
            <TextField
              fullWidth
              id={`profile-${name}`}
              name={name}
              label={label}
              value={values[name]}
              onChange={handleChange}
              onBlur={handleBlur}
              error={Boolean(touched[name] && errors[name])}
              helperText={touched[name] && errors[name]}
              {...props}
            />
          );
          return (
            <Form noValidate>
              <Grid container spacing={2.5}>
                <Grid item xs={12} sm={6}>
                  <TextField fullWidth label="Username" value={data?.user?.username || ""} InputProps={{ readOnly: true }} helperText="Tidak dapat diubah di sini" />
                </Grid>
                <Grid item xs={12} sm={6}>
                  <TextField fullWidth label="Email" value={data?.user?.email || ""} InputProps={{ readOnly: true }} helperText="Tidak dapat diubah di sini" />
                </Grid>
                <Grid item xs={12}>
                  {field("nama_lengkap", "Nama Lengkap", { required: true, inputProps: { maxLength: 200 } })}
                </Grid>
                <Grid item xs={12} sm={6}>
                  {field("handphone", "No. Handphone", { inputProps: { maxLength: 24, inputMode: "tel" }, placeholder: "08xxxxxxxxxx" })}
                </Grid>
                <Grid item xs={12} sm={6}>
                  {field("telephone", "No. Telepon", { inputProps: { maxLength: 24, inputMode: "tel" } })}
                </Grid>
                <Grid item xs={12} sm={6}>
                  {field("jenkel", "Jenis Kelamin", {
                    select: true,
                    children: [
                      <MenuItem key="" value="">Belum diisi</MenuItem>,
                      <MenuItem key="m" value="m">Laki-laki</MenuItem>,
                      <MenuItem key="f" value="f">Perempuan</MenuItem>,
                    ],
                  })}
                </Grid>
                <Grid item xs={12}>
                  {field("alamat", "Alamat", { multiline: true, minRows: 2, inputProps: { maxLength: 200 } })}
                </Grid>
                {status && (
                  <Grid item xs={12}>
                    <Alert severity="error">{status}</Alert>
                  </Grid>
                )}
                <Grid item xs={12}>
                  <Stack direction="row" justifyContent="flex-end">
                    <Button
                      type="submit"
                      variant="contained"
                      disabled={isSubmitting || !dirty}
                      startIcon={isSubmitting ? <CircularProgress size={16} color="inherit" /> : <TickCircle />}
                    >
                      Simpan Profil
                    </Button>
                  </Stack>
                </Grid>
              </Grid>
            </Form>
          );
        }}
      </Formik>
    </MainCard>
  );
}
