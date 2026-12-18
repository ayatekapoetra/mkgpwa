import dynamic from 'next/dynamic';

const InvoiceEksternalScreen = dynamic(() => import('views/accounting/invoice-eksternal'), { ssr: false });

export default function Page() {
  return <InvoiceEksternalScreen />;
}
