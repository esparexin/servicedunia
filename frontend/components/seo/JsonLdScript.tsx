export function JsonLdScript({ data }: { data: Record<string, unknown> | Array<Record<string, unknown> | null> | null }) {
  if (!data) return null;
  const normalized = Array.isArray(data) ? data.filter(Boolean) : data;
  if (Array.isArray(normalized) && normalized.length === 0) return null;

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(normalized) }}
    />
  );
}
