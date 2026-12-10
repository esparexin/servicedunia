import { JobSheetDetailPanel } from '@/components/admin/JobSheetDetailPanel';

export default async function AdminJobSheetDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <JobSheetDetailPanel jobSheetId={id} />;
}
