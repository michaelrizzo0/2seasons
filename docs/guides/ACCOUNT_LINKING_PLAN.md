# Household & Secondary Contact Plan

The team asked for a way to let multiple household members share a single customer profile (e.g., Michael invites spouse Kayly). Below is the proposed approach before we begin implementation.

## Goals

- Allow the primary contact to add secondary household members who can log in, view invoices, and schedule service.
- Support invitations by email or SMS (reference code or link) so a spouse without an email can still join.
- Maintain a clear audit trail tying every secondary login back to the primary customer record.

## Proposed Data Model

- **customers** (existing) — represents the household account.
- **customer_contacts** *(new table)*
  - `id` (uuid)
  - `customer_id` (fk → customers.id)
  - `first_name`, `last_name`
  - `email` (nullable, unique per contact)
  - `phone` (nullable)
  - `role` enum: `primary`, `secondary`
  - `relationship` (spouse, partner, property-manager, etc.)
  - `invitation_token`, `invited_at`, `accepted_at` for onboarding
  - `created_at`, `updated_at`

- **customer_contact_logins** *(new table)* — tracks authentication method per contact (keeps parity with employee portal logic).

## Invitation Flow

1. Primary contact opens “Household Members” in the customer portal.
2. Adds spouse/partner with either email or mobile phone.
3. System creates `customer_contacts` row + invitation token.
4. Send branded email/SMS (mirrors employee invite styling) with activation link and optional reference code.
5. Secondary contact completes signup → we link the resulting customer portal user to the same `customer_id`.

## Reference Code Logic

- Generate a short alphanumeric code (e.g., `MRIZ-1A2B`).
- Show it to the primary contact as a backup way for the spouse to claim access.
- When the spouse clicks “Have a household code?” they can enter the code + last name to verify.

## Permissions

- Primary contact defaults to `role = primary` (full control).
- Secondary contacts inherit read/write access but cannot delete the account or manage billing preferences unless promoted.
- Add per-contact notification preferences (email/SMS) so both parties receive appointment updates.

## Next Steps

1. Design `customer_contacts` schema + RLS policies (align with existing Supabase structure).
2. Build API endpoints:
   - `POST /api/customer/contacts` (invite)
   - `GET /api/customer/contacts` (list)
   - `POST /api/customer/contacts/accept` (claim invitation)
3. Create React screens for household management and invitation acceptance.
4. Reuse the new email/SMS templates for invitations.
5. Update documentation once implemented.

*Last updated: October 2025*
