'use client';

// REACT
import { Fragment, useState } from 'react';

// COMPONENTS
import MainCard from 'components/MainCard';
import Breadcrumbs from 'components/@extended/Breadcrumbs';
import { APP_DEFAULT_PATH } from 'config';

// THIRD - PARTY
import * as Yup from 'yup';
import moment from 'moment';
import { Formik } from 'formik';
import axiosServices from 'utils/axios';
import {
  useRouter,
  useParams
} from 'next/navigation';

import BtnBack from 'components/BtnBack';
import FormikFormCreate from './form';
import AlertNotification from 'components/@extended/AlertNotification';
import { openNotification } from 'api/notification';
import { useShowDeliveryOrder } from 'api/delivery-order';
import Alert from '@mui/material/Alert';

const breadcrumbLinks = [
  { title: 'Home', to: APP_DEFAULT_PATH },
  { title: 'Delivery Order', to: '/delivery-order' },
  { title: 'Detail' }
];

export default function FormShowScreen() {
  const { id } = useParams();
  const router = useRouter();
  const { data: initialValues, dataLoading } = useShowDeliveryOrder(id);
  const [isDeleting, setIsDeleting] = useState(false);

  const dateTimeSchema = Yup.string()
    .required('Tanggal wajib diisi')
    .test('valid-datetime', 'Format tanggal dan waktu tidak valid', (value) => !value || moment(value, 'DD-MM-YYYY HH:mm', true).isValid());

  console.log('ID.', initialValues);

  const validationSchema = Yup.object().shape({
    do_date: Yup.date().required('Tanggal wajib diisi'),
    bisnis_id: Yup.string().required('Bisnis unit oleh harus terisi'),
    pemasok_id: Yup.string().required('Pemasok wajib diisi'),
    delivered_at: dateTimeSchema.label('Tanggal estimasi kirim'),
    est_received: dateTimeSchema.label('Tanggal estimasi tiba'),
    narasi: Yup.string().required('Keterangan wajib diisi'),
    via: Yup.string().required('Via pengiriman wajib diisi'),
    type: Yup.string().required('Type pengiriman wajib diisi'),
    jenis: Yup.string().required('Jenis barang wajib diisi'),
    forwarder: Yup.string().required('Forwarder wajib diisi'),
    items: Yup.array()
      .of(
        Yup.object().shape({
          pickup: Yup.number().required('Qty perintah pickup wajib diisi').min(1, 'Jumlah minimal 1')
        })
      )
      .min(1, 'Minimal 1 item harus diisi')
  });

  const onSubmitHandle = async (values) => {
    console.log(values);
    // try {
    //     const resp = await axiosServices.post('api/msc/delivery-order/create', values)
    //     // console.log('resp-api.', resp)
    //     openNotification(msgSuccess)
    //     router.push('/logistik/delivery-order')
    // } catch (error) {
    //     // console.log('err-api.', error);
    //     openNotification(msgError)
    // }
  };

  // PRD-P2PAP-001 FR-2.4: DO yang sudah dicatat sebagai utang/uang muka wajib diberi alasan pembatalan.
  const accounting = initialValues?.accounting || null;
  const accountingActive = accounting?.accounting_status === 'ENQUEUED' && !accounting?.cancelled_at;

  const askReason = () => {
    const text = window.prompt('DO ini sudah dicatat ke akuntansi (utang belum ditagih / uang muka). Tulis alasan pembatalan (minimal 10 karakter):', '');
    if (text === null) return null;
    if (text.trim().length < 10) {
      window.alert('Alasan minimal 10 karakter.');
      return null;
    }
    return text.trim();
  };

  const onDeleteHandle = async () => {
    if (isDeleting) return;
    let reason;
    if (accountingActive) {
      reason = askReason();
      if (!reason) return;
    } else if (!window.confirm('Hapus delivery order ini?')) {
      return;
    }

    setIsDeleting(true);
    try {
      let response;
      try {
        response = await axiosServices.post(`/scm/delivery-order/${id}/destroy`, reason ? { reason } : {});
      } catch (error) {
        const code = error?.diagnostic?.code || error?.response?.data?.diagnostic?.code;
        if (code !== 'DO_CANCEL_REASON_REQUIRED' || reason) throw error;
        reason = askReason();
        if (!reason) return;
        response = await axiosServices.post(`/scm/delivery-order/${id}/destroy`, { reason });
      }
      const cancelled = response?.data?.rows?.accounting;
      openNotification({
        open: true,
        title: 'success',
        message: cancelled ? 'Delivery Order dibatalkan; jurnal pembalik dikirim ke akunting.' : 'Delivery Order berhasil dihapus...',
        alert: { color: 'success' }
      });
      router.push('/delivery-order');
    } catch (error) {
      openNotification({
        open: true,
        title: 'error',
        message: error?.diagnostic?.error || error?.response?.data?.diagnostic?.error || error?.message || 'Delivery Order gagal dihapus...',
        alert: { color: 'error' }
      });
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <Fragment>
      <Breadcrumbs custom heading={'Detail Delivery Order'} links={breadcrumbLinks} />
      <MainCard title={<BtnBack href={'/delivery-order'} />} content={true}>
        <AlertNotification />
        {accounting && accounting.accounting_status && accounting.accounting_status !== 'NOT_APPLICABLE' ? (
          <Alert severity={accounting.cancelled_at ? 'warning' : 'info'} sx={{ mb: 2 }}>
            {accounting.cancelled_at
              ? `DO dibatalkan ${String(accounting.cancelled_at).slice(0, 10)}: ${accounting.cancel_reason || '-'}. Jurnal pembalik dikirim ke akunting.`
              : `Dicatat ke akuntansi (utang diakui saat DO) — tanggal jurnal ${accounting.posting_date || '-'}: barang dalam perjalanan Rp ${Number(accounting.transit_amount || 0).toLocaleString('id-ID')}, utang belum ditagih Rp ${Number(accounting.accrual_amount || 0).toLocaleString('id-ID')}, uang muka terpakai Rp ${Number(accounting.advance_applied || 0).toLocaleString('id-ID')}.`}
          </Alert>
        ) : null}
        <Formik initialValues={initialValues} validationSchema={validationSchema} enableReinitialize={true} onSubmit={onSubmitHandle}>
          {(formikProps) => {
            return !dataLoading && <FormikFormCreate {...formikProps} onDelete={onDeleteHandle} isDeleting={isDeleting} />;
          }}
        </Formik>
      </MainCard>
    </Fragment>
  );
}
