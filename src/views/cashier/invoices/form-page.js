"use client";

import { useParams } from "next/navigation";
import { Alert, Box, CircularProgress } from "@mui/material";

import { useInvoiceAccess, useInvoiceDetail, useInvoiceOptions } from "api/ar-invoices";
import Breadcrumbs from "components/@extended/Breadcrumbs";
import BtnBack from "components/BtnBack";
import MainCard from "components/MainCard";
import { APP_DEFAULT_PATH } from "config";

import InvoiceForm from "./form";

export default function InvoiceFormPage({ mode = "create" }) {
  const params = useParams();
  const isEdit = mode === "edit";
  const { permissions, loading: accessLoading, error: accessError } = useInvoiceAccess();
  const allowed = isEdit ? permissions.can_update : permissions.can_create;
  const { options, loading: optionsLoading, error: optionsError } = useInvoiceOptions(allowed);
  const { data, loading: detailLoading, error: detailError } = useInvoiceDetail(isEdit ? params?.id : null, isEdit && allowed);

  const heading = isEdit ? "Ubah Draft Invoice" : "Buat Invoice";
  const back = isEdit ? `/invoices/${params?.id}` : "/invoices";

  let content;
  if (accessLoading || (allowed && optionsLoading) || (isEdit && allowed && detailLoading)) {
    content = (
      <Box py={8} display="flex" justifyContent="center">
        <CircularProgress />
      </Box>
    );
  } else if (accessError || optionsError || detailError) {
    content = <Alert severity="error">Gagal memuat form invoice. {(accessError || optionsError || detailError)?.message || (accessError || optionsError || detailError)?.diagnostic?.error}</Alert>;
  } else if (!allowed) {
    content = <Alert severity="warning">Anda tidak memiliki hak akses untuk {isEdit ? "mengubah" : "membuat"} invoice.</Alert>;
  } else if (isEdit && data && !data.permissions?.can_edit) {
    content = <Alert severity="warning">Invoice hanya dapat diubah saat berstatus Draft.</Alert>;
  } else {
    content = <InvoiceForm mode={mode} initialData={isEdit ? data : null} options={options} />;
  }

  return (
    <>
      <Breadcrumbs
        custom
        heading={heading}
        links={[
          { title: "Home", to: APP_DEFAULT_PATH },
          { title: "Chasier" },
          { title: "Invoices", to: "/invoices" },
          { title: isEdit ? data?.header?.display_no || "Ubah" : "Buat" },
        ]}
      />
      <MainCard title={<BtnBack href={back} />} content>
        {content}
      </MainCard>
    </>
  );
}
