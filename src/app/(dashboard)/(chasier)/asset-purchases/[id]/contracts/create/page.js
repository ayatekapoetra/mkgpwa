import ContractForm from 'views/asset-purchases/contract-form';

export default function Page({ params }) { return <ContractForm purchaseId={params.id} />; }
