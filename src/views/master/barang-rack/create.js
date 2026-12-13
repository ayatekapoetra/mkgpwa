'use client';

import { Fragment } from 'react';
import { useRouter } from 'next/navigation';
import { useSWRConfig } from 'swr';

import MainCard from 'components/MainCard';
import { APP_DEFAULT_PATH } from 'config';
import Breadcrumbs from 'components/@extended/Breadcrumbs';
import BtnBack from 'components/BtnBack';

import { openNotification } from 'api/notification';
import { createBarangRack, endpoints } from 'api/barang-rack';

import RackForm from './rack-form';

const breadcrumbLinks = [{ title: 'Home', to: APP_DEFAULT_PATH }, { title: 'Rack Barang', to: '/barang-rack' }, { title: 'Create' }];

const initialValues = { gudang_id: '', kode: '', nama: '' };

export default function AddBarangRackScreen() {
  const route = useRouter();
  const { mutate } = useSWRConfig();

  const onSubmit = async (payload) => {
    await createBarangRack(payload);
    // Segarkan list & ringkasan yang sudah ter-cache.
    mutate((key) => typeof key === 'string' && key.startsWith(endpoints.key));
    openNotification({ open: true, title: 'success', message: `Rack ${payload.kode} berhasil dibuat...`, alert: { color: 'success' } });
    route.push('/barang-rack');
  };

  return (
    <Fragment>
      <Breadcrumbs custom heading={'Add Rack Barang'} links={breadcrumbLinks} />
      <MainCard title={<BtnBack href={'/barang-rack'} />} secondary={null} content={true}>
        <RackForm initialValues={initialValues} onSubmit={onSubmit} submitLabel="Simpan" />
      </MainCard>
    </Fragment>
  );
}
