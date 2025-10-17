import { cookies } from "next/headers";
import { SignJWT, jwtVerify } from "jose";

const CUSTOMER_COOKIE_NAME = "customer_session";
const FALLBACK_SECRET = "customer-portal-secret-change-me";
const SESSION_MAX_AGE_SECONDS = Number(process.env.CUSTOMER_SESSION_EXPIRY ?? 60 * 60 * 24 * 30);

const customerJwtSecret = new TextEncoder().encode(
  process.env.CUSTOMER_JWT_SECRET || process.env.JWT_SECRET || FALLBACK_SECRET
);

export type HouseholdContactRole = "primary" | "secondary";

export interface CustomerSessionPayload {
  customerId: string;
  email: string;
  contactId: string | null;
  contactRole: HouseholdContactRole | null;
}

interface CreateSessionOptions {
  contactId?: string | null;
  contactRole?: HouseholdContactRole | null;
}

export async function createCustomerSession(
  customerId: string,
  email: string,
  options: CreateSessionOptions = {}
): Promise<string> {
  const tokenPayload: CustomerSessionPayload = {
    customerId,
    email,
    contactId: options.contactId ?? null,
    contactRole: options.contactRole ?? null,
  };

  const token = await new SignJWT(tokenPayload)
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${SESSION_MAX_AGE_SECONDS}s`)
    .sign(customerJwtSecret);

  const cookieStore = await cookies();
  cookieStore.set(CUSTOMER_COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: SESSION_MAX_AGE_SECONDS,
    path: "/",
  });

  return token;
}

export async function getCustomerSession(): Promise<CustomerSessionPayload | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(CUSTOMER_COOKIE_NAME)?.value;

  if (!token) {
    return null;
  }

  try {
    const { payload } = await jwtVerify(token, customerJwtSecret);
    if (!payload.customerId || typeof payload.customerId !== "string") {
      return null;
    }
    return {
      customerId: payload.customerId,
      email: typeof payload.email === "string" ? payload.email : "",
      contactId: typeof payload.contactId === "string" ? payload.contactId : null,
      contactRole:
        payload.contactRole === "primary" || payload.contactRole === "secondary"
          ? payload.contactRole
          : null,
    };
  } catch {
    await clearCustomerSession();
    return null;
  }
}

export async function clearCustomerSession(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(CUSTOMER_COOKIE_NAME);
}
