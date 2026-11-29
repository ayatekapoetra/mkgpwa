"use client";

import { Alert, Box, CircularProgress, Grid } from "@mui/material";

import Breadcrumbs from "components/@extended/Breadcrumbs";
import { APP_DEFAULT_PATH } from "config";
import { useMyProfile } from "api/profile";

import ProfileForm from "./ProfileForm";
import PasswordForm from "./PasswordForm";

// Edit Profile — dibuka dari menu profil di header aplikasi
export default function EditProfilePage() {
  const { data, error, loading } = useMyProfile();

  let profile;
  if (loading) {
    profile = (
      <Box py={8} display="flex" justifyContent="center">
        <CircularProgress />
      </Box>
    );
  } else if (error || !data) {
    profile = <Alert severity="error">Gagal memuat profil. {error?.diagnostic?.message || error?.message || ""}</Alert>;
  } else {
    profile = <ProfileForm data={data} />;
  }

  return (
    <>
      <Breadcrumbs custom heading="Edit Profile" links={[{ title: "Home", to: APP_DEFAULT_PATH }, { title: "Edit Profile" }]} />
      <Grid container spacing={3}>
        <Grid item xs={12} md={7}>
          {profile}
        </Grid>
        <Grid item xs={12} md={5}>
          <PasswordForm />
        </Grid>
      </Grid>
    </>
  );
}
