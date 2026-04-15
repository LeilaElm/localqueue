import { NextResponse } from "next/server";
import { z } from "zod";

import { logger } from "@/lib/logger";

const twilioWebhookSchema = z.object({
  MessageSid: z.string().optional(),
  MessageStatus: z.string().optional(),
  To: z.string().optional(),
  ErrorCode: z.string().optional(),
  ErrorMessage: z.string().optional(),
});

export async function POST(request: Request) {
  try {
    const form = await request.formData();
    const payload = twilioWebhookSchema.parse({
      MessageSid: form.get("MessageSid")?.toString(),
      MessageStatus: form.get("MessageStatus")?.toString(),
      To: form.get("To")?.toString(),
      ErrorCode: form.get("ErrorCode")?.toString(),
      ErrorMessage: form.get("ErrorMessage")?.toString(),
    });

    if (payload.ErrorCode || payload.MessageStatus === "failed") {
      logger.warn("twilio_webhook_sms_failure", {
        sid: payload.MessageSid,
        to: payload.To,
        status: payload.MessageStatus,
        errorCode: payload.ErrorCode,
        errorMessage: payload.ErrorMessage,
      });
    }

    return new NextResponse("ok", { status: 200 });
  } catch (error) {
    logger.error("twilio_webhook_invalid_payload", {
      reason: error instanceof Error ? error.message : "unknown_error",
    });
    return NextResponse.json({ error: "INVALID_TWILIO_WEBHOOK_PAYLOAD" }, { status: 400 });
  }
}
