import dynamic from 'next/dynamic';

const Screen = dynamic(() => import('views/cashier/transfer-bank-kas/form'), { ssr: false });

export default function Page() {
  return <Screen />;
}
