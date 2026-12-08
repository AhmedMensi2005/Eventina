import { Suspense } from "react";
import PublicCompanyProfile from "@/features/navigation/company/PublicCompanyProfile";

type Props = { params: Promise<{ id: string }> };

async function CompanyContent({ params }: Props) {
  const { id } = await params;
  const companyId = /^\d+$/.test(id) ? Number(id) : NaN;
  const validId = Number.isSafeInteger(companyId) && companyId > 0;

  return <PublicCompanyProfile key={id} companyId={validId ? companyId : null} />;
}

export default function CompanyPage({ params }: Props) {
  return (
    <Suspense fallback={<p role="status">Chargement de l’organisation…</p>}>
      <CompanyContent params={params} />
    </Suspense>
  );
}
