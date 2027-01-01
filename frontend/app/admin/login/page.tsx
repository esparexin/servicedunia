import { StaffLoginForm } from '@/components/auth/StaffLoginForm';

export default function AdminLoginPage() {
  return (
    <StaffLoginForm
      title="Admin Sign In"
      subtitle="Sign in with your staff account"
      redirectTo="/admin/dashboard"
    />
  );
}
