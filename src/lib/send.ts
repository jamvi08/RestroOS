/**
 * Send JSON to one of our own routes and read the JSON that comes back.
 * A failed request throws the server's message, with its `code` when it has one.
 */
export async function send<T = unknown>(url: string, body?: unknown, method = "POST"): Promise<T> {
  const res = await fetch(url, {
    method,
    ...(body !== undefined && { headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw Object.assign(new Error(json.message || ""), { code: json.code as string | undefined });
  return json as T;
}

export const errorCode = (err: unknown) => (err as { code?: string } | null)?.code;
