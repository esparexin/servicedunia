import { AdminQuotationDetailView } from '@/components/admin/AdminQuotationDetailView';

export default async function AdminQuotationDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <AdminQuotationDetailView id={id} />;
}
