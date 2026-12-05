'use client';

import { useParams } from 'next/navigation';

// PROJECT IMPORTS
import ReceiptForm from 'views/fuel-management/receipts/form';

const FuelReceiptEditPage = () => {
  const { id } = useParams();
  return <ReceiptForm key={id} id={id} />;
};

export default FuelReceiptEditPage;
