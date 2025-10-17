import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase";

function formatPhone(p: string) {
  const digits = p.replace(/\D/g, "").slice(-10);
  return digits.replace(/(\d{3})(\d{3})(\d{4})/, "($1) $2-$3");
}

function normalizeEmail(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;

  const atIndex = trimmed.indexOf("@");
  if (atIndex === -1) return trimmed.toLowerCase();

  let localPart = trimmed.slice(0, atIndex);
  const domainPart = trimmed.slice(atIndex + 1).toLowerCase();

  if (!domainPart) return null;

  if (domainPart === "gmail.com" || domainPart === "googlemail.com") {
    localPart = localPart.replace(/\./g, "").replace(/\+.*$/, "");
  }

  return `${localPart.toLowerCase()}@${domainPart}`;
}

export async function POST(req: NextRequest) {
  const body = await req.json();
  const supa = supabaseAdmin();

  if (body.action === "lookup") {
    const { phone, email } = body;
    let q = supa.from("clients").select("*").limit(1);
    if (phone) q = q.eq("phone", formatPhone(phone));
    if (email) q = q.eq("email", normalizeEmail(email) || "");
    const { data } = await q.maybeSingle();
    return NextResponse.json({ found: !!data, client: data || null });
  }

  if (body.action === "upsert") {
    const c = body.client;
    c.phone = c.phone ? formatPhone(c.phone) : null;
    c.email = normalizeEmail(c.email);
    const { data, error } = await supa.from("clients").upsert(c).select("*").single();
    if (error) return NextResponse.json({ ok: false, error }, { status: 400 });
    return NextResponse.json({ ok: true, client: data });
  }

  return NextResponse.json({ ok:false }, { status: 400 });
}
