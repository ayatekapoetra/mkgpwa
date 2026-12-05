'use client';

import { useParams } from 'next/navigation';

// PROJECT IMPORTS
import TransferForm from 'views/fuel-management/transfers/form';

const FuelTransferEditPage = () => {
  const { id } = useParams();
  return <TransferForm key={id} id={id} />;
};

export default FuelTransferEditPage;
