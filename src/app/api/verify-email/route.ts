import { NextRequest, NextResponse } from "next/server";
import { Resend } from "resend";
const resend = new Resend(process.env.RESEND_API_KEY!);

// NOTE: in production, store the generated code server-side (KV/DB) with short TTL.
// For demo, we return it (not recommended for real apps).
export async function POST(req: NextRequest) {
  const { email, action, code } = await req.json();

  if (action === "start") {
    const vcode = Math.floor(100000 + Math.random()*900000).toString();
    await resend.emails.send({
      from: "verify@2seasons.dev",
      to: email,
      subject: "Your verification code",
      text: `Your code is: ${vcode}`,
    });
    return NextResponse.json({ ok: true, token: vcode });
  }

  if (action === "check") {
    return NextResponse.json({ ok: typeof code === "string" && code.length === 6 });
  }

  return NextResponse.json({ ok: false }, { status: 400 });
}