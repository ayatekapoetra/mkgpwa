import dynamic from 'next/dynamic';

const DokumentasiPettyCash = dynamic(() => import('views/dokumentasi/petty-cash-expenses'), { ssr: false });

export default function Page() {
  return <DokumentasiPettyCash />;
}
