import { NextResponse } from "next/server";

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
const ALLOWED_EXTENSION =
  /\.(pdf|doc|docx|rtf|txt|png|jpe?g|webp|zip)$/i;

const readField = (form: FormData, key: string) =>
  String(form.get(key) ?? "").trim();

const isEmail = (value: string) => /^\S+@\S+\.\S+$/.test(value);

export async function POST(request: Request) {
  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return NextResponse.json(
      { success: false, error: "Invalid request body." },
      { status: 400 }
    );
  }

  const name = readField(form, "name");
  const email = readField(form, "email");
  const position = readField(form, "position");
  const phone = readField(form, "phone");
  const location = readField(form, "location");
  const portfolio = readField(form, "portfolio");
  const message = readField(form, "message");

  if (!name || !isEmail(email) || !position || !message) {
    return NextResponse.json(
      {
        success: false,
        error: "Please complete your name, email, position and message.",
      },
      { status: 422 }
    );
  }

  const files: { field: string; file: File }[] = [];

  for (const field of ["resume", "documents"]) {
    for (const entry of form.getAll(field)) {
      if (!(entry instanceof File) || entry.size === 0) continue;

      if (!ALLOWED_EXTENSION.test(entry.name)) {
        return NextResponse.json(
          { success: false, error: `Unsupported file type: ${entry.name}` },
          { status: 422 }
        );
      }

      if (entry.size > MAX_FILE_BYTES) {
        return NextResponse.json(
          {
            success: false,
            error: `${entry.name} is larger than 4 MB.`,
          },
          { status: 413 }
        );
      }

      files.push({ field, file: entry });
    }
  }

  if (files.length === 0) {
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

  const accessKey =
    process.env.CONTACT_ACCESS_KEY ??
    process.env.NEXT_PUBLIC_CONTACT_ACCESS_KEY;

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
    outgoing.append("subject", `New application: ${position} — ${name}`);
    outgoing.append("from_name", "GROOVESTREET Careers");
    outgoing.append("name", name);
    outgoing.append("email", email);
    outgoing.append("replyto", email);
    outgoing.append("position", position);
    if (phone) outgoing.append("phone", phone);
    if (location) outgoing.append("location", location);
    if (portfolio) outgoing.append("portfolio", portfolio);
    outgoing.append("message", message);

    for (const { field, file } of files) {
      outgoing.append(field, file, file.name);
    }

    const response = await fetch(WEB3FORMS_ENDPOINT, {
      method: "POST",
      body: outgoing,
    });

    const body = (await response.json().catch(() => null)) as {
      success?: boolean;
      message?: string;
    } | null;

    if (!response.ok || !body?.success) {
      return NextResponse.json(
        {
          success: false,
          error: body?.message ?? "Could not send the application.",
        },
        { status: 502 }
      );
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : "Network error",
      },
      { status: 500 }
    );
  }
}
