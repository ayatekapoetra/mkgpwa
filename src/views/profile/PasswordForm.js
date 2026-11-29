"use client";

import { useState } from "react";
import { Formik, Form } from "formik";
import * as Yup from "yup";

import { Alert, Button, CircularProgress, IconButton, InputAdornment, Stack, TextField, Typography } from "@mui/material";
import { Eye, EyeSlash, Lock } from "iconsax-react";

import MainCard from "components/MainCard";
import { openNotification } from "api/notification";
import { changeMyPassword, profileError } from "api/profile";

const schema = Yup.object({
  current_password: Yup.string().required("Password saat ini harus diisi"),
  new_password: Yup.string()
    .required("Password baru harus diisi")
    .min(6, "Password minimal 6 karakter")
    .notOneOf([Yup.ref("current_password")], "Password baru harus berbeda dengan password saat ini"),
  confirm_password: Yup.string()
    .required("Konfirmasi password harus diisi")
    .oneOf([Yup.ref("new_password")], "Konfirmasi password tidak cocok"),
});

const empty = { current_password: "", new_password: "", confirm_password: "" };

const notify = (color, message) => openNotification({ open: true, title: color === "success" ? "Berhasil" : "Gagal", message, alert: { color } });

export default function PasswordForm() {
  const [show, setShow] = useState({});

  const handleSubmit = async (values, { setErrors, setStatus, setSubmitting, resetForm }) => {
    setStatus(null);
    try {
      const res = await changeMyPassword(values);
      resetForm({ values: empty, status: { success: res.message || "Password berhasil diubah" } });
      notify("success", "Password berhasil diubah");
    } catch (error) {
      const { message, fields } = profileError(error, "Gagal mengubah password");
      setErrors(fields);
      setStatus({ error: message });
      notify("error", message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <MainCard title="Ganti Password">
      <Formik initialValues={empty} validationSchema={schema} onSubmit={handleSubmit}>
        {({ values, errors, touched, handleChange, handleBlur, isSubmitting, status }) => {
          const field = (name, label, autoComplete) => (
            <TextField
              fullWidth
              id={`password-${name}`}
              name={name}
              label={label}
              type={show[name] ? "text" : "password"}
              autoComplete={autoComplete}
              value={values[name]}
              onChange={handleChange}
              onBlur={handleBlur}
              error={Boolean(touched[name] && errors[name])}
              helperText={touched[name] && errors[name]}
              InputProps={{
                endAdornment: (
                  <InputAdornment position="end">
                    <IconButton
                      aria-label={show[name] ? `Sembunyikan ${label}` : `Tampilkan ${label}`}
                      onClick={() => setShow((s) => ({ ...s, [name]: !s[name] }))}
                      edge="end"
                      size="small"
                    >
                      {show[name] ? <EyeSlash size={18} /> : <Eye size={18} />}
                    </IconButton>
                  </InputAdornment>
                ),
              }}
            />
          );
          return (
            <Form noValidate>
              <Stack spacing={2.5}>
                <Typography variant="body2" color="text.secondary">
                  Masukkan password saat ini untuk konfirmasi. Password baru minimal 6 karakter dan berlaku pada login berikutnya.
                </Typography>
                {field("current_password", "Password Saat Ini", "current-password")}
                {field("new_password", "Password Baru", "new-password")}
                {field("confirm_password", "Ulangi Password Baru", "new-password")}
                {status?.error && <Alert severity="error">{status.error}</Alert>}
                {status?.success && <Alert severity="success">{status.success}</Alert>}
                <Stack direction="row" justifyContent="flex-end">
                  <Button
                    type="submit"
                    variant="contained"
                    disabled={isSubmitting}
                    startIcon={isSubmitting ? <CircularProgress size={16} color="inherit" /> : <Lock />}
                  >
                    Ubah Password
                  </Button>
                </Stack>
              </Stack>
            </Form>
          );
        }}
      </Formik>
    </MainCard>
  );
}
