import { redirect } from 'next/navigation';
import { buildDeskUrl } from '@/lib/desk-url';

export default function AdminCustomersRedirectPage() {
  redirect(buildDeskUrl('/customers'));
}
