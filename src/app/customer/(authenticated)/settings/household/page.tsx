"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useToast } from "@/components/Toast";
import { useCustomerAuth } from "@/contexts/CustomerAuthContext";

interface HouseholdContact {
  id: string;
  customer_id: string;
  first_name: string;
  last_name: string;
  email: string | null;
  phone: string | null;
  role: "primary" | "secondary";
  relationship: string | null;
  invitation_token: string | null;
  invitation_code: string | null;
  invited_via: string | null;
  invited_at: string | null;
  accepted_at: string | null;
  last_login_at: string | null;
  created_at: string;
  updated_at: string;
}

interface HouseholdResponse {
  contacts: HouseholdContact[];
  summary: {
    total: number;
    accepted: number;
    pending: number;
  };
}

interface InviteFormState {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  relationship: string;
}

const initialFormState: InviteFormState = {
  firstName: "",
  lastName: "",
  email: "",
  phone: "",
  relationship: "",
};

function formatDate(value?: string | null) {
  if (!value) return "—";
  try {
    return new Intl.DateTimeFormat("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    }).format(new Date(value));
  } catch {
    return "—";
  }
}

function statusBadge(contact: HouseholdContact) {
  if (contact.role === "primary") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 text-emerald-700 px-3 py-1 text-xs font-semibold dark:bg-emerald-500/15 dark:text-emerald-300">
        <span className="h-1.5 w-1.5 rounded-full bg-emerald-600 dark:bg-emerald-300" aria-hidden />
        Account Owner
      </span>
    );
  }

  if (contact.accepted_at) {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-blue-100 text-blue-700 px-3 py-1 text-xs font-semibold dark:bg-sky-500/15 dark:text-sky-300">
        <span className="h-1.5 w-1.5 rounded-full bg-blue-600 dark:bg-sky-300" aria-hidden />
        Active
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 text-amber-700 px-3 py-1 text-xs font-semibold dark:bg-amber-500/15 dark:text-amber-200">
      <span className="h-1.5 w-1.5 rounded-full bg-amber-500 dark:bg-amber-300 animate-pulse" aria-hidden />
      Pending Invite
    </span>
  );
}

export default function HouseholdSettingsPage() {
  const { user } = useCustomerAuth();
  const { showToast } = useToast();
  const [contacts, setContacts] = useState<HouseholdContact[]>([]);
  const [summary, setSummary] = useState<HouseholdResponse["summary"] | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showInviteForm, setShowInviteForm] = useState(false);
  const [formState, setFormState] = useState<InviteFormState>(initialFormState);

  const loadHousehold = useCallback(async (): Promise<HouseholdResponse> => {
    const response = await fetch("/api/customer/contacts", {
      credentials: "include",
    });

    let data: HouseholdResponse;
    try {
      data = await response.json();
    } catch {
      throw new Error("Failed to load household contacts");
    }

    if (!response.ok) {
      throw new Error((data as any)?.error || "Failed to load household contacts");
    }

    return data;
  }, []);

  useEffect(() => {
    let ignore = false;

    (async () => {
      setIsLoading(true);
      try {
        const data = await loadHousehold();
        if (ignore) return;
        setContacts(data.contacts);
        setSummary(data.summary);
      } catch (error: any) {
        if (ignore) return;
        console.error("Failed to load household contacts", error);
        showToast(error?.message || "Could not load household contacts", "error");
      } finally {
        if (!ignore) {
          setIsLoading(false);
        }
      }
    })();

    return () => {
      ignore = true;
    };
  }, [loadHousehold, showToast]);

  const primaryContact = useMemo(
    () => contacts.find((contact) => contact.role === "primary"),
    [contacts]
  );

  const secondaryContacts = useMemo(
    () => contacts.filter((contact) => contact.role !== "primary"),
    [contacts]
  );

  const handleInputChange = (field: keyof InviteFormState) => (event: React.ChangeEvent<HTMLInputElement>) => {
    setFormState((prev) => ({ ...prev, [field]: event.target.value }));
  };

  const resetForm = () => {
    setFormState(initialFormState);
    setShowInviteForm(false);
  };

  const handleInvite = async (event: React.FormEvent) => {
    event.preventDefault();

    if (!formState.email.trim() && !formState.phone.trim()) {
      showToast("Add an email or mobile number so we can send the invite.", "error");
      return;
    }

    setIsSubmitting(true);

    try {
      const response = await fetch("/api/customer/contacts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          first_name: formState.firstName,
          last_name: formState.lastName,
          email: formState.email || undefined,
          phone: formState.phone || undefined,
          relationship: formState.relationship || undefined,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Failed to invite household member");
      }

      const refreshed = await loadHousehold();
      setContacts(refreshed.contacts);
      setSummary(refreshed.summary);

      showToast("Invitation sent successfully.", "success");
      resetForm();
    } catch (error: any) {
      console.error("Household invite failed", error);
      showToast(error?.message || "Failed to invite household member", "error");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCopyCode = async (code?: string | null) => {
    if (!code) {
      return;
    }

    try {
      await navigator.clipboard.writeText(code);
      showToast("Reference code copied to clipboard", "success");
    } catch (error: any) {
      console.error("Failed to copy invitation code", error);
      showToast("Could not copy the code. Try again.", "error");
    }
  };

  return (
    <div className="space-y-8">
      <div className="glass p-6 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <h2 className="text-xl font-semibold text-slate-900 dark:text-white">
              Household Access
            </h2>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Share portal access with the people who help manage your home or property.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowInviteForm((value) => !value)}
            className="inline-flex items-center gap-2 rounded-full bg-blue-600 px-4 py-2 text-sm font-semibold text-white shadow-[0_10px_30px_rgba(37,99,235,0.25)] transition hover:bg-blue-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400/60 focus-visible:ring-offset-2 focus-visible:ring-offset-white dark:bg-sky-500 dark:hover:bg-sky-400 dark:focus-visible:ring-sky-300 dark:focus-visible:ring-offset-0"
          >
            <span className="text-lg leading-none">＋</span>
            Invite Household Member
          </button>
        </div>

        {summary && (
          <dl className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="rounded-2xl bg-slate-50/80 dark:bg-white/5 border border-slate-200/70 dark:border-white/10 p-4">
              <dt className="text-xs uppercase tracking-[0.3em] text-slate-400 dark:text-slate-500">Total Members</dt>
              <dd className="text-2xl font-semibold text-slate-900 dark:text-white mt-2">{summary.total}</dd>
            </div>
            <div className="rounded-2xl bg-blue-50/60 dark:bg-sky-500/10 border border-blue-200/60 dark:border-sky-500/30 p-4">
              <dt className="text-xs uppercase tracking-[0.3em] text-blue-500 dark:text-sky-300">Active</dt>
              <dd className="text-2xl font-semibold text-blue-700 dark:text-sky-200 mt-2">{summary.accepted}</dd>
            </div>
            <div className="rounded-2xl bg-amber-50/70 dark:bg-amber-500/10 border border-amber-200/70 dark:border-amber-500/30 p-4">
              <dt className="text-xs uppercase tracking-[0.3em] text-amber-600 dark:text-amber-300">Pending</dt>
              <dd className="text-2xl font-semibold text-amber-700 dark:text-amber-200 mt-2">{summary.pending}</dd>
            </div>
          </dl>
        )}
      </div>

      {showInviteForm && (
        <form onSubmit={handleInvite} className="glass p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-lg font-semibold text-slate-900 dark:text-white">Invite Someone</h3>
              <p className="text-sm text-slate-500 dark:text-slate-400">
                Send a secure link so they can set up their own login.
              </p>
            </div>
            <button
              type="button"
              onClick={resetForm}
              className="text-sm font-medium text-slate-500 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white"
            >
              Cancel
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-600 dark:text-slate-300 mb-2">
                First Name
              </label>
              <input
                type="text"
                value={formState.firstName}
                onChange={handleInputChange("firstName")}
                required
                className="w-full rounded-xl border border-slate-200/70 dark:border-white/10 bg-white dark:bg-white/5 px-4 py-2.5 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-400/60 dark:focus:ring-sky-300/60"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-600 dark:text-slate-300 mb-2">
                Last Name
              </label>
              <input
                type="text"
                value={formState.lastName}
                onChange={handleInputChange("lastName")}
                required
                className="w-full rounded-xl border border-slate-200/70 dark:border-white/10 bg-white dark:bg-white/5 px-4 py-2.5 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-400/60 dark:focus:ring-sky-300/60"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-600 dark:text-slate-300 mb-2">
                Email (optional)
              </label>
              <input
                type="email"
                value={formState.email}
                onChange={handleInputChange("email")}
                placeholder="their@email.com"
                className="w-full rounded-xl border border-slate-200/70 dark:border-white/10 bg-white dark:bg-white/5 px-4 py-2.5 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-400/60 dark:focus:ring-sky-300/60"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-600 dark:text-slate-300 mb-2">
                Mobile Phone (optional)
              </label>
              <input
                type="tel"
                value={formState.phone}
                onChange={handleInputChange("phone")}
                placeholder="(555) 123-4567"
                className="w-full rounded-xl border border-slate-200/70 dark:border-white/10 bg-white dark:bg-white/5 px-4 py-2.5 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-400/60 dark:focus:ring-sky-300/60"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-600 dark:text-slate-300 mb-2">
              Relationship (optional)
            </label>
            <input
              type="text"
              value={formState.relationship}
              onChange={handleInputChange("relationship")}
              placeholder="Spouse, partner, property manager..."
              className="w-full rounded-xl border border-slate-200/70 dark:border-white/10 bg-white dark:bg-white/5 px-4 py-2.5 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-400/60 dark:focus:ring-sky-300/60"
            />
          </div>

          <div className="flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={resetForm}
              className="text-sm font-medium text-slate-500 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex items-center justify-center rounded-full bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white shadow-[0_12px_30px_rgba(37,99,235,0.30)] transition hover:bg-blue-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400/70 focus-visible:ring-offset-2 focus-visible:ring-offset-white disabled:cursor-not-allowed disabled:opacity-60 dark:bg-sky-500 dark:hover:bg-sky-400 dark:focus-visible:ring-sky-300/60 dark:focus-visible:ring-offset-0"
            >
              {isSubmitting ? "Sending…" : "Send Invitation"}
            </button>
          </div>
        </form>
      )}

      <div className="space-y-6">
        <div className="glass p-6">
          <div className="flex items-start justify-between">
            <div>
              <h3 className="text-lg font-semibold text-slate-900 dark:text-white">
                Account Owner
              </h3>
              <p className="text-sm text-slate-500 dark:text-slate-400">
                Primary contact responsible for service approvals and billing.
              </p>
            </div>
            {primaryContact && statusBadge(primaryContact)}
          </div>

          <dl className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
            <div>
              <dt className="text-slate-500 dark:text-slate-400">Name</dt>
              <dd className="text-slate-900 dark:text-white font-medium mt-1">
                {primaryContact
                  ? `${primaryContact.first_name} ${primaryContact.last_name}`
                  : user?.email}
              </dd>
            </div>
            <div>
              <dt className="text-slate-500 dark:text-slate-400">Email</dt>
              <dd className="text-slate-900 dark:text-white font-medium mt-1">
                {primaryContact?.email || user?.email || "—"}
              </dd>
            </div>
            <div>
              <dt className="text-slate-500 dark:text-slate-400">Phone</dt>
              <dd className="text-slate-900 dark:text-white font-medium mt-1">
                {primaryContact?.phone || "—"}
              </dd>
            </div>
            <div>
              <dt className="text-slate-500 dark:text-slate-400">Last Login</dt>
              <dd className="text-slate-900 dark:text-white font-medium mt-1">
                {formatDate(primaryContact?.last_login_at)}
              </dd>
            </div>
          </dl>
        </div>

        <div className="glass p-6">
          <div className="flex items-start justify-between">
            <div>
              <h3 className="text-lg font-semibold text-slate-900 dark:text-white">
                Household Members
              </h3>
              <p className="text-sm text-slate-500 dark:text-slate-400">
                People with access to scheduling, invoices, and service updates.
              </p>
            </div>
            <span className="text-xs font-medium text-slate-400">
              {secondaryContacts.length} member{secondaryContacts.length === 1 ? "" : "s"}
            </span>
          </div>

          {isLoading ? (
            <div className="flex items-center gap-3 text-sm text-slate-500 dark:text-slate-300 mt-6">
              <span className="h-2.5 w-2.5 rounded-full bg-blue-400 animate-pulse" />
              Loading household members…
            </div>
          ) : secondaryContacts.length === 0 ? (
            <div className="mt-6 rounded-2xl border border-dashed border-slate-300/60 dark:border-white/15 p-6 text-center">
              <p className="text-sm text-slate-500 dark:text-slate-400">
                No additional household members yet. Invite someone to share access.
              </p>
            </div>
          ) : (
            <ul className="mt-6 space-y-4">
              {secondaryContacts.map((contact) => (
                <li
                  key={contact.id}
                  className="rounded-2xl border border-slate-200/70 dark:border-white/10 bg-white/60 dark:bg-white/5 p-4 transition hover:shadow-[0_16px_45px_rgba(15,23,42,0.12)]"
                >
                  <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-3">
                        <p className="text-base font-semibold text-slate-900 dark:text-white">
                          {contact.first_name} {contact.last_name}
                        </p>
                        {statusBadge(contact)}
                      </div>
                      <p className="text-sm text-slate-500 dark:text-slate-400">
                        {contact.relationship || "Household member"}
                      </p>
                    </div>
                    <div className="flex items-center gap-4 text-sm text-slate-500 dark:text-slate-400">
                      <div className="flex items-center gap-2">
                        <svg className="w-4 h-4 text-slate-400" viewBox="0 0 20 20" fill="currentColor">
                          <path d="M2.94 6.342l1.414-1.414 12.02 12.02-1.414 1.414-2.343-2.344c-1.012.656-2.16 1.075-3.36 1.201-2.825.284-5.37-1.234-6.741-3.7-.377-.676.08-1.521.84-1.521.298 0 .577.15.746.4 1.06 1.602 2.866 2.558 4.76 2.342.64-.072 1.25-.264 1.808-.556l-1.57-1.57c-.44.163-.908.252-1.386.252-2.21 0-4-1.79-4-4 0-.478.089-.946.253-1.386l-1.647-1.646zm3.293-3.293c1.044-.69 2.274-1.04 3.53-.99 2.826.118 5.38 1.636 6.75 4.102.377.676-.08 1.521-.84 1.521-.298 0-.577-.15-.746-.4-1.06-1.602-2.866-2.558-4.76-2.342-.64.072-1.25.264-1.808.556l1.581 1.58c.426-.162.88-.249 1.327-.249 2.21 0 4 1.79 4 4 0 .45-.076.89-.222 1.3l-1.655-1.655a2 2 0 00-2.828 0l-.707.707-5.66-5.66c.469-.495 1.002-.92 1.612-1.272z" />
                        </svg>
                        <span>{contact.email || "No email"}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <svg className="w-4 h-4 text-slate-400" viewBox="0 0 20 20" fill="currentColor">
                          <path d="M2 3a1 1 0 011-1h3.28a1 1 0 01.948.684l1.1 3.3a1 1 0 01-.342 1.09l-1.6 1.2a11.037 11.037 0 005.516 5.516l1.2-1.6a1 1 0 011.09-.342l3.3 1.1a1 1 0 01.684.949V17a1 1 0 01-1 1h-2C8.82 18 2 11.18 2 3V3z" />
                        </svg>
                        <span>{contact.phone || "No phone"}</span>
                      </div>
                    </div>
                  </div>

                  {!contact.accepted_at && (
                    <div className="mt-4 rounded-xl bg-slate-50/70 dark:bg-white/5 border border-dashed border-slate-300/70 dark:border-white/15 p-4 text-sm text-slate-500 dark:text-slate-300">
                      <div className="flex flex-wrap items-center gap-3 justify-between">
                        <div className="space-y-1">
                          <p className="font-medium text-slate-600 dark:text-slate-200">
                            Invitation Code
                          </p>
                          <p className="text-base font-semibold tracking-[0.35em] text-slate-900 dark:text-white uppercase">
                            {contact.invitation_code || "—"}
                          </p>
                          <p className="text-xs text-slate-400 dark:text-slate-500">
                            Share this code + their last name if they prefer entering it manually.
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleCopyCode(contact.invitation_code)}
                          className="inline-flex items-center gap-2 rounded-full border border-slate-300/70 dark:border-white/15 px-4 py-2 text-xs font-semibold text-slate-600 hover:text-slate-900 hover:border-slate-400 dark:text-slate-200 dark:hover:text-white"
                        >
                          Copy Code
                        </button>
                      </div>
                    </div>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
