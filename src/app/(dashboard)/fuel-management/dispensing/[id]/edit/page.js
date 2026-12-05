'use client';

import { useParams } from 'next/navigation';

// PROJECT IMPORTS
import DispensingForm from 'views/fuel-management/dispensing/form';

const FuelDispensingEditPage = () => {
  const { id } = useParams();
  return <DispensingForm key={id} id={id} />;
};

export default FuelDispensingEditPage;
