import { ERROR_CODES } from '@servicedunia/contracts';
import { ErrorView } from '@/components/ui/ErrorView';

export default function NotFound() {
  return (
    <ErrorView
      audience="public"
      code={ERROR_CODES.NOT_FOUND}
      status={404}
      primaryHref="/services"
      primaryLabel="Browse Services"
      secondaryHref="/"
      secondaryLabel="Return Home"
      showWhatsAppSupport
    />
  );
}
