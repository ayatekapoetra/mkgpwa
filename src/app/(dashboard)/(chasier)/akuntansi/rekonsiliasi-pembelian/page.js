import dynamic from 'next/dynamic';

const RekonsiliasiPembelianScreen = dynamic(() => import('views/accounting/rekonsiliasi-pembelian'), { ssr: false });

export default function Page() {
  return <RekonsiliasiPembelianScreen />;
}
