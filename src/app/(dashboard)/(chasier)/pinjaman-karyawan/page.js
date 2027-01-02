import dynamic from 'next/dynamic';

const Screen = dynamic(() => import('views/cashier/pinjaman-karyawan'), { ssr: false });

export default function Page() {
  return <Screen />;
}
