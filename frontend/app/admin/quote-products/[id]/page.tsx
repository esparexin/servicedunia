import { AdminQuoteProductEditor } from '@/components/admin/AdminQuoteProductEditor';

export default async function AdminQuoteProductEditPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <AdminQuoteProductEditor productId={id} />;
}
