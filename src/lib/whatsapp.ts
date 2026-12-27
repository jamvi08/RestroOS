/**
 * WhatsApp messages go out through the gateway at msg.axiosiiitl.dev, from its one number.
 * How it works: https://msg.axiosiiitl.dev/docs
 * Server only: whoever has WA_API_KEY can send as that number.
 */
const GATEWAY_URL = "https://msg.axiosiiitl.dev";

// The gateway waits up to 30 seconds for WhatsApp and asks callers to allow at least 35.
// Routes that send a message set `maxDuration` above this.
const TIMEOUT_MS = 40_000;

/** The message didn't go out. `code` is the gateway's reason, such as "rate_limited", or one of ours. */
export class WhatsAppError extends Error {
  readonly code: string;

  constructor(code: string, message: string) {
    super(`${message} (${code})`);
    this.name = "WhatsAppError";
    this.code = code;
  }
}

async function sendToGateway(to: string, text: string) {
  const key = process.env.WA_API_KEY;
  if (!key) throw new WhatsAppError("no_key", "WA_API_KEY is not set");

  let res: Response;
  try {
    res = await fetch(new URL("/v1/messages", process.env.WA_SERVER_URL || GATEWAY_URL), {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({ to, text }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch (err) {
    const { message, cause } = err as Error & { cause?: { code?: string } };
    throw new WhatsAppError("no_answer", `The gateway didn't answer: ${cause?.code ?? message}`);
  }

  // Not JSON when the web server in front of the gateway refuses, or when WA_SERVER_URL is some other site
  const answer: { ok?: boolean; id?: number; error?: string; code?: string } | null = await res.json().catch(() => null);
  if (!res.ok || !answer?.ok) {
    throw new WhatsAppError(answer?.code ?? `http_${res.status}`, answer?.error ?? "The gateway gave no reason");
  }
  return answer;
}

/**
 * Sends a WhatsApp text to a 10-digit Indian mobile number; *bold* works.
 * Throws a WhatsAppError if it didn't go out. In development it prints the text
 * in the terminal instead, and `simulated` is true.
 */
export async function sendWhatsAppText(phone: string, text: string): Promise<{ simulated: boolean }> {
  const digits = phone.replace(/\D/g, "").slice(-10);
  if (digits.length !== 10) throw new WhatsAppError("bad_recipient", "Not a 10-digit mobile number");

  try {
    const { id } = await sendToGateway(`91${digits}`, text);
    console.log(`WhatsApp message ${id} sent to ••••${digits.slice(-4)}`);
    return { simulated: false };
  } catch (err) {
    // Never in production: login codes would show on screen for anyone
    if (process.env.NODE_ENV === "production") throw err;
    console.warn(`\n[WhatsApp test mode] Not sent to +91 ${digits}. ${(err as Error).message}\n${text}\n`);
    return { simulated: true };
  }
}
