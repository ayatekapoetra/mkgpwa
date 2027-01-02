import dynamic from 'next/dynamic';

const Screen = dynamic(() => import('views/cashier/pinjaman-karyawan/detail'), { ssr: false });

export default function Page() {
  return <Screen />;
}
