import VendorForm from 'views/asset-purchases/vendor-form';

export default function Page({ params }) { return <VendorForm purchaseId={params.id} />; }
