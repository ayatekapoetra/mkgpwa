import dynamic from 'next/dynamic';

const InvoiceEksternalDetail = dynamic(() => import('views/accounting/invoice-eksternal/detail'), { ssr: false });

export default function Page() {
  return <InvoiceEksternalDetail />;
}
