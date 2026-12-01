export const REQUIRED_FIELDS: Array<
  "id" | "title" | "evidence" | "what-was-tried" | "why-left" | "closes-when" | "status"
>;

interface RegisterEntry {
  id: string;
  fields: Partial<Record<string, string>>;
}

export function parseEntries(registerText: string): RegisterEntry[];

export function checkRegisterSchema(
  registerPath: string,
  repoRoot: string
): { ok: boolean; errors: string[]; entryCount: number };
