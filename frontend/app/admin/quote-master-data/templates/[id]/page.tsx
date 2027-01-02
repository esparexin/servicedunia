import { AdminQuoteTemplateEditor } from '@/components/admin/AdminQuoteTemplateEditor';

export default async function AdminQuoteTemplateDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <AdminQuoteTemplateEditor templateId={id} />;
}
