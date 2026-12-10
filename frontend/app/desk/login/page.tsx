import { StaffLoginForm } from '@/components/auth/StaffLoginForm';

export default function DeskLoginPage() {
  return (
    <StaffLoginForm
      title="ServiceDunia Desk"
      subtitle="Staff sign-in for Job Sheets & Customers"
      redirectTo="/desk/job-sheets"
    />
  );
}
