import { NextResponse } from "next/server";
import {
  cleanFileName,
  cleanMultiline,
  cleanSingleLine,
  getClientIp,
  hasOversizedBody,
  isTrustedOrigin,
  rateLimit,
} from "@/lib/security";

/**
 * Careers application endpoint.
 *
 * Accepts the multipart form (including CV and supporting documents) and
 * forwards it to Web3Forms so the application lands in the GROOVESTREET inbox.
 * File attachments are part of Web3Forms' paid plan; the key is read
 * server-side so it never ships to the browser.
 */

const WEB3FORMS_ENDPOINT = "https://api.web3forms.com/submit";
const MAX_FILE_BYTES = 4 * 1024 * 1024;
const MAX_TOTAL_BYTES = 8 * 1024 * 1024;
const MAX_BODY_BYTES = MAX_TOTAL_BYTES + 1024 * 1024;
const MAX_FILES = 5;
const RATE_LIMIT = 3;
const RATE_WINDOW_MS = 60 * 60 * 1000;
const ALLOWED_EXTENSION =
  /\.(pdf|doc|docx|rtf|txt|png|jpe?g|webp|zip)$/i;

const readField = (form: FormData, key: string, maxLength: number) => {
  const value = form.get(key);
  return typeof value === "string" ? cleanSingleLine(value, maxLength) : "";
};

const isEmail = (value: string) => /^\S+@\S+\.\S+$/.test(value);

export async function POST(request: Request) {
  if (!isTrustedOrigin(request)) {
    return NextResponse.json(
      { success: false, error: "Request blocked." },
      { status: 403 }
    );
  }

  const limit = rateLimit(
    `careers:${getClientIp(request)}`,
    RATE_LIMIT,
    RATE_WINDOW_MS
  );

  if (!limit.allowed) {
    return NextResponse.json(
      { success: false, error: "Too many applications. Please try again later." },
      {
        status: 429,
        headers: { "Retry-After": String(limit.retryAfter ?? 60) },
      }
    );
  }

  if (hasOversizedBody(request, MAX_BODY_BYTES)) {
    return NextResponse.json(
      { success: false, error: "Attachments are too large. Keep them under 8 MB in total." },
      { status: 413 }
    );
  }

  const contentType = request.headers.get("content-type") ?? "";
  if (!contentType.toLowerCase().includes("multipart/form-data")) {
    return NextResponse.json(
      { success: false, error: "Unsupported content type." },
      { status: 415 }
    );
  }

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return NextResponse.json(
      { success: false, error: "Invalid request body." },
      { status: 400 }
    );
  }

  const name = readField(form, "name", 120);
  const email = readField(form, "email", 254);
  const position = readField(form, "position", 120);
  const phone = readField(form, "phone", 40);
  const location = readField(form, "location", 120);
  const portfolio = readField(form, "portfolio", 300);
  const rawMessage = form.get("message");
  const message =
    typeof rawMessage === "string" ? cleanMultiline(rawMessage, 5_000) : "";

  if (!name || !isEmail(email) || !position || !message) {
    return NextResponse.json(
      {
        success: false,
        error: "Please complete your name, email, position and message.",
      },
      { status: 422 }
    );
  }

  const files: { field: string; file: File; name: string }[] = [];

  for (const field of ["resume", "documents"]) {
    for (const entry of form.getAll(field)) {
      if (!(entry instanceof File) || entry.size === 0) continue;

      if (files.length >= MAX_FILES) {
        return NextResponse.json(
          { success: false, error: `Attach no more than ${MAX_FILES} files.` },
          { status: 422 }
        );
      }

      const originalName = entry.name.split(/[\\/]/).pop() || "file";

      if (!ALLOWED_EXTENSION.test(originalName)) {
        return NextResponse.json(
          { success: false, error: `Unsupported file type: ${originalName}` },
          { status: 422 }
        );
      }

      if (entry.size > MAX_FILE_BYTES) {
        return NextResponse.json(
          {
            success: false,
            error: `${originalName} is larger than 4 MB.`,
          },
          { status: 413 }
        );
      }

      files.push({
        field,
        file: entry,
        name: cleanFileName(originalName),
      });
    }
  }

  if (!files.some(({ field }) => field === "resume")) {
    return NextResponse.json(
      { success: false, error: "Please attach your CV or résumé." },
      { status: 422 }
    );
  }

  const totalBytes = files.reduce((sum, { file }) => sum + file.size, 0);
  if (totalBytes > MAX_TOTAL_BYTES) {
    return NextResponse.json(
      { success: false, error: "Attachments are too large. Keep them under 8 MB in total." },
      { status: 413 }
    );
  }

  const accessKey = process.env.CONTACT_ACCESS_KEY;

  if (!accessKey) {
    return NextResponse.json(
      {
        success: false,
        error:
          "Applications are not configured yet. Add CONTACT_ACCESS_KEY to .env.local.",
      },
      { status: 503 }
    );
  }

  try {
    const outgoing = new FormData();
    outgoing.append("access_key", accessKey);
    outgoing.append(
      "subject",
      cleanSingleLine(`New application: ${position} — ${name}`, 180)
    );
    outgoing.append("from_name", "GROOVESTREET Careers");
    outgoing.append("name", name);
    outgoing.append("email", email);
    outgoing.append("replyto", email);
    outgoing.append("position", position);
    if (phone) outgoing.append("phone", phone);
    if (location) outgoing.append("location", location);
    if (portfolio) outgoing.append("portfolio", portfolio);
    outgoing.append("message", message);

    for (const { field, file, name: fileName } of files) {
      outgoing.append(field, file, fileName);
    }

    const response = await fetch(WEB3FORMS_ENDPOINT, {
      method: "POST",
      signal: AbortSignal.timeout(15_000),
      body: outgoing,
    });

    const body = (await response.json().catch(() => null)) as {
      success?: boolean;
    } | null;

    if (!response.ok || !body?.success) {
      console.error("Web3Forms rejected a careers application", {
        status: response.status,
      });
      return NextResponse.json(
        {
          success: false,
          error: "Could not send the application. Please try again.",
        },
        { status: 502 }
      );
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Careers application delivery failed", error);
    return NextResponse.json(
      {
        success: false,
        error: "Could not send the application. Please try again.",
      },
      { status: 502 }
    );
  }
}
