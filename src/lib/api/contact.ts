import type { ApiResponse, ContactPayload } from "@/types";
import { apiRequest, isApiConfigured } from "./client";

/**
 * Contact submissions always go through a server endpoint. The Web3Forms
 * access key is server-only, which keeps it out of the browser bundle and lets
 * the API route apply origin checks and rate limits.
 */
export const contactApi = {
  async send(payload: ContactPayload): Promise<ApiResponse> {
    return apiRequest(isApiConfigured ? "/contact" : "/api/contact", {
      method: "POST",
      credentials: "same-origin",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
  },
};
