import dynamic from 'next/dynamic';

const InvoiceEksternalForm = dynamic(() => import('views/accounting/invoice-eksternal/form'), { ssr: false });

export default function Page() {
  return <InvoiceEksternalForm />;
}
