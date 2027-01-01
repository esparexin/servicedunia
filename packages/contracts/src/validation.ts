export interface ZodLikeIssue {
  path?: PropertyKey[];
  message?: string;
}

export interface ZodLikeSchema<T> {
  safeParse: (input: unknown) => {
    success: boolean;
    data?: T;
    error?: {
      issues?: ZodLikeIssue[];
      errors?: ZodLikeIssue[];
    };
  };
}

export type ContractValidationResult<T> =
  | { ok: true; data: T }
  | { ok: false; message: string; fieldErrors: Record<string, string> };

/**
 * Shared Zod validation & fieldErrors mapper consumed by both backend middleware
 * and frontend forms so validation messages and rules have a single SSOT.
 */
export function parseWithContractSchema<T>(
  schema: ZodLikeSchema<T>,
  input: unknown,
): ContractValidationResult<T> {
  const result = schema.safeParse(input);
  if (result.success) {
    return { ok: true, data: result.data as T };
  }

  const issues = Array.isArray(result.error?.issues)
    ? result.error.issues
    : Array.isArray(result.error?.errors)
      ? result.error.errors
      : [];
  const fieldErrors: Record<string, string> = {};
  const parts: string[] = [];

  for (const issue of issues) {
    const path = Array.isArray(issue.path) && issue.path.length > 0
      ? issue.path.map((segment) => String(segment)).join('.')
      : 'body';
    const msg = String(issue.message || 'Invalid value');
    if (path !== 'body' && !fieldErrors[path]) {
      fieldErrors[path] = msg;
    }
    parts.push(`${path} - ${msg}`);
  }

  return {
    ok: false,
    message: parts.join(', ') || 'Validation failed',
    fieldErrors,
  };
}

/** Validate a single field against a shared Zod object schema (for inline onBlur feedback). */
export function validateContractField(
  schema: ZodLikeSchema<unknown>,
  input: unknown,
  fieldName: string,
): string | undefined {
  const res = parseWithContractSchema(schema, input);
  return res.ok ? undefined : res.fieldErrors[fieldName];
}
