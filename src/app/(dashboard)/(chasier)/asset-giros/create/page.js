import AssetGiroForm from 'views/asset-purchases/giro-form';

// ?instruction= (tombol "Terbitkan giro" di instruksi) / ?contract= (tombol "Giro jaminan" di kontrak).
export default function Page({ searchParams }) {
  return <AssetGiroForm initialInstructionId={searchParams?.instruction || ''} initialContractId={searchParams?.contract || ''} />;
}
