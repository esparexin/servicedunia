import { JobSheetDetailPanel } from '@/components/admin/JobSheetDetailPanel';

export default async function DeskJobSheetDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <JobSheetDetailPanel jobSheetId={id} />;
}
