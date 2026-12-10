import { redirect } from 'next/navigation';
import { buildDeskUrl } from '@/lib/desk-url';

export default function AdminJobSheetsRedirectPage() {
  redirect(buildDeskUrl('/job-sheets'));
}
