import Twilio from "twilio";

import { logger } from "@/lib/logger";

type TwilioEnv = {
  accountSid: string;
  authToken: string;
  fromPhoneNumber: string;
};

type SendSmsInput = {
  to: string;
  body: string;
};

type SendJoinSmsInput = {
  to: string;
  customerName: string;
  position: number;
  shopName: string;
  estimatedMinutes: number;
};

type SendCallSmsInput = {
  to: string;
  shopName: string;
};

function getTwilioEnv(): TwilioEnv {
  const accountSid = process.env.TWILIO_ACCOUNT_SID;
  const authToken = process.env.TWILIO_AUTH_TOKEN;
  const fromPhoneNumber = process.env.TWILIO_PHONE_NUMBER;

  if (!accountSid || !authToken || !fromPhoneNumber) {
    throw new Error(
      "Missing Twilio environment variables: TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, TWILIO_PHONE_NUMBER.",
    );
  }

  return { accountSid, authToken, fromPhoneNumber };
}

function getTwilioClient() {
  const env = getTwilioEnv();
  return {
    client: Twilio(env.accountSid, env.authToken),
    fromPhoneNumber: env.fromPhoneNumber,
  };
}

function wait(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Sends an SMS with one retry. Errors are logged and returned instead of thrown.
 */
export async function sendSms({ to, body }: SendSmsInput) {
  try {
    const { client, fromPhoneNumber } = getTwilioClient();
    const message = await client.messages.create({
      to,
      from: fromPhoneNumber,
      body,
    });
    return { ok: true as const, sid: message.sid };
  } catch (firstError) {
    logger.warn("twilio_send_failed_retrying", {
      to,
      reason: firstError instanceof Error ? firstError.message : "unknown_error",
    });

    await wait(350);

    try {
      const { client, fromPhoneNumber } = getTwilioClient();
      const message = await client.messages.create({
        to,
        from: fromPhoneNumber,
        body,
      });
      return { ok: true as const, sid: message.sid };
    } catch (secondError) {
      logger.error("twilio_send_failed", {
        to,
        reason: secondError instanceof Error ? secondError.message : "unknown_error",
      });
      return { ok: false as const, error: "SMS_SEND_FAILED" };
    }
  }
}

/**
 * Sends queue join confirmation SMS.
 */
export async function sendJoinSms({
  to,
  customerName,
  position,
  shopName,
  estimatedMinutes,
}: SendJoinSmsInput) {
  const body = `Bonjour ${customerName}, vous etes ${position}e dans la file chez ${shopName}. Attente estimee : ~${estimatedMinutes} min.`;
  return sendSms({ to, body });
}

/**
 * Sends "your turn" notification SMS.
 */
export async function sendCallSms({ to, shopName }: SendCallSmsInput) {
  const body = `C'est votre tour chez ${shopName} ! Revenez dans les 5 minutes.`;
  return sendSms({ to, body });
}
