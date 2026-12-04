import { NextResponse } from "next/server";
import {
  cleanMultiline,
  cleanSingleLine,
  getClientIp,
  hasOversizedBody,
  isTrustedOrigin,
  rateLimit,
} from "@/lib/security";

/**
 * Contact form endpoint.
 *
 * Forwards the submission to Web3Forms, whose free tier needs nothing but an
 * access key — no server, no database, no paid plan. The key is read
 * server-side so it never ships to the browser.
 *
 * Configure it by adding CONTACT_ACCESS_KEY to .env.local (get one free at
 * https://web3forms.com — the key is tied to the inbox that receives the mail).
 */

const WEB3FORMS_ENDPOINT = "https://api.web3forms.com/submit";
const MAX_BODY_BYTES = 32 * 1024;
const MAX_NAME = 120;
const MAX_EMAIL = 254;
const MAX_MESSAGE = 5_000;
const RATE_LIMIT = 5;
const RATE_WINDOW_MS = 10 * 60 * 1000;

interface ContactPayload {
  name: string;
  email: string;
  message: string;
}

const isEmail = (value: string) => /^\S+@\S+\.\S+$/.test(value);

const isPayloadValid = (value: unknown): value is ContactPayload => {
  if (typeof value !== "object" || value === null) return false;

  const payload = value as Record<string, unknown>;
  return (
    typeof payload.name === "string" &&
    payload.name.trim().length > 0 &&
    payload.name.trim().length <= MAX_NAME &&
    typeof payload.email === "string" &&
    payload.email.length <= MAX_EMAIL &&
    isEmail(payload.email) &&
    typeof payload.message === "string" &&
    payload.message.trim().length > 0 &&
    payload.message.trim().length <= MAX_MESSAGE
  );
};

export async function POST(request: Request) {
  if (!isTrustedOrigin(request)) {
    return NextResponse.json(
      { success: false, error: "Request blocked." },
      { status: 403 }
    );
  }

  const limit = rateLimit(
    `contact:${getClientIp(request)}`,
    RATE_LIMIT,
    RATE_WINDOW_MS
  );

  if (!limit.allowed) {
    return NextResponse.json(
      { success: false, error: "Too many requests. Please try again later." },
      {
        status: 429,
        headers: { "Retry-After": String(limit.retryAfter ?? 60) },
      }
    );
  }

  if (hasOversizedBody(request, MAX_BODY_BYTES)) {
    return NextResponse.json(
      { success: false, error: "Request body is too large." },
      { status: 413 }
    );
  }

  const contentType = request.headers.get("content-type") ?? "";
  if (!contentType.toLowerCase().includes("application/json")) {
    return NextResponse.json(
      { success: false, error: "Unsupported content type." },
      { status: 415 }
    );
  }

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json(
      { success: false, error: "Invalid request body." },
      { status: 400 }
    );
  }

  if (!isPayloadValid(payload)) {
    return NextResponse.json(
      { success: false, error: "Please complete all fields with a valid email." },
      { status: 422 }
    );
  }

  const accessKey = process.env.CONTACT_ACCESS_KEY;

  if (!accessKey) {
    // No key configured: fail loudly rather than silently dropping the message.
    return NextResponse.json(
      {
        success: false,
        error:
          "Contact email is not configured yet. Add CONTACT_ACCESS_KEY to .env.local.",
      },
      { status: 503 }
    );
  }

  const name = cleanSingleLine(payload.name, MAX_NAME);
  const email = cleanSingleLine(payload.email, MAX_EMAIL);
  const message = cleanMultiline(payload.message, MAX_MESSAGE);

  try {
    const response = await fetch(WEB3FORMS_ENDPOINT, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      signal: AbortSignal.timeout(10_000),
      body: JSON.stringify({
        access_key: accessKey,
        subject: cleanSingleLine(`New enquiry from ${name}`, 150),
        from_name: "GROOVESTREET Website",
        name,
        email,
        message,
        // Keeps Web3Forms from treating the reply-to as the sender.
        replyto: email,
      }),
    });

    const body = (await response.json().catch(() => null)) as {
      success?: boolean;
    } | null;

    if (!response.ok || !body?.success) {
      console.error("Web3Forms rejected a contact submission", {
        status: response.status,
      });
      return NextResponse.json(
        { success: false, error: "Could not send the message. Please try again." },
        { status: 502 }
      );
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Contact form delivery failed", error);
    return NextResponse.json(
      { success: false, error: "Could not send the message. Please try again." },
      { status: 502 }
    );
  }
}
