import type { Metadata } from 'next';
import type { ApprovalDecision } from '@servicedunia/contracts';
import { PublicJobSheetView } from '@/components/public/PublicJobSheetView';

export const metadata: Metadata = {
  title: 'Customer Job Sheet',
  robots: { index: false, follow: false },
};

export default async function CustomerJobSheetPage({
  params,
  searchParams,
}: {
  params: Promise<{ token: string }>;
  searchParams: Promise<{ decision?: string; token?: string }>;
}) {
  const { token: viewToken } = await params;
  const query = await searchParams;
  const normalized = query.decision?.toLowerCase();
  const initialDecision: ApprovalDecision | null =
    normalized === 'approve' ? 'APPROVED' : normalized === 'reject' ? 'REJECTED' : null;

  return (
    <PublicJobSheetView
      viewToken={viewToken}
      initialDecision={initialDecision}
      approvalToken={query.token}
    />
  );
}
