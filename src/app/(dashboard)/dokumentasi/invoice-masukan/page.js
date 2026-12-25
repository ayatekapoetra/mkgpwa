import dynamic from 'next/dynamic';

const DokumentasiInvoiceMasukan = dynamic(() => import('views/dokumentasi/invoice-masukan'), { ssr: false });

export default function Page() {
  return <DokumentasiInvoiceMasukan />;
}
