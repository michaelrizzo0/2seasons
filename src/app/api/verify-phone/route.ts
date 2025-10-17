import { NextRequest, NextResponse } from "next/server";
import twilio from "twilio";

const client = twilio(process.env.TWILIO_ACCOUNT_SID!, process.env.TWILIO_AUTH_TOKEN!);
const serviceSid = process.env.TWILIO_VERIFY_SERVICE_SID!;

export async function POST(req: NextRequest) {
  const body = await req.json();
  if (body.action === "start") {
    await client.verify.v2.services(serviceSid).verifications.create({ to: body.phone, channel: "sms" });
    return NextResponse.json({ ok: true });
  }
  if (body.action === "check") {
    const { code, phone } = body;
    const result = await client.verify.v2.services(serviceSid).verificationChecks.create({ to: phone, code });
    return NextResponse.json({ ok: result.status === "approved" });
  }
  return NextResponse.json({ ok: false }, { status: 400 });
}