import { redirect } from 'next/navigation';
import { buildDeskUrl } from '@/lib/desk-url';

export default async function AdminJobSheetDetailRedirectPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  redirect(buildDeskUrl(`/job-sheets/${id}`));
}
