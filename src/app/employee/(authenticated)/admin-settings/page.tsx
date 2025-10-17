"use client";

import { useState, useEffect } from "react";
import { useEmployeeAuth } from "@/contexts/EmployeeAuthContext";
import { useToast } from "@/components/Toast";
import { POSITION_LABELS, type EmployeePosition } from "@/types/employee";
import { logger } from '@/lib/logger';

interface CompanySettings {
  id: string;
  max_booking_advance_days: number;
  min_booking_advance_hours: number;
  allow_emergency_bookings: boolean;
  business_timezone: string;
  emergency_phone: string;
  payroll_period_weeks: 1 | 2 | 3 | 4;
  payroll_start_day: number;
  send_booking_confirmations: boolean;
  send_reminder_emails: boolean;
  reminder_hours_before: number;
  require_password_change_days: number;
  session_timeout_minutes: number;
}

interface Invitation {
  id: string;
  email: string;
  first_name: string;
  last_name: string;
  position: string;
  status: string;
  invited_at: string;
  expires_at: string;
  invited_by?: {
    first_name: string;
    last_name: string;
  };
}

interface PositionChange {
  id: string;
  employee_id: string;
  employee_name: string;
  old_position: string;
  new_position: string;
  changed_by_name: string;
  changed_at: string;
  reason?: string;
}

interface AddEmployeeModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

const TIMEZONES = [
  "America/New_York",
  "America/Chicago",
  "America/Denver",
  "America/Los_Angeles",
  "America/Phoenix",
  "America/Anchorage",
  "Pacific/Honolulu",
];

const DAYS_OF_WEEK = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];

function AddEmployeeModal({ isOpen, onClose, onSuccess }: AddEmployeeModalProps) {
  const { showToast } = useToast();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [invitationResult, setInvitationResult] = useState<{
    invite_link: string;
    temporary_password: string;
  } | null>(null);

  const [formData, setFormData] = useState({
    email: "",
    first_name: "",
    last_name: "",
    position: "hvac_tech" as EmployeePosition,
    reports_to: "",
  });

  const [employees, setEmployees] = useState<Array<{ id: string; first_name: string; last_name: string }>>([]);

  useEffect(() => {
    if (isOpen) {
      loadEmployees();
    }
  }, [isOpen]);

  async function loadEmployees() {
    try {
      const response = await fetch("/api/admin/employees/relationships");
      if (response.ok) {
        const data = await response.json();
        setEmployees(data.employees || []);
      }
    } catch (error) {
      logger.error({ error: error.message || error, stack: error.stack }, 'Failed to load employees');
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      const response = await fetch("/api/admin/employees/invite", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Failed to create invitation");
      }

      setInvitationResult({
        invite_link: data.invite_link,
        temporary_password: data.temporary_password,
      });

      showToast("Employee invitation created successfully", "success");
      onSuccess();
    } catch (error: any) {
      showToast(error.message || "Failed to create invitation", "error");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleClose = () => {
    setFormData({
      email: "",
      first_name: "",
      last_name: "",
      position: "hvac_tech",
      reports_to: "",
    });
    setInvitationResult(null);
    onClose();
  };

  const copyToClipboard = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    showToast(`${label} copied to clipboard`, "success");
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="glass rounded-xl2 p-6 max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-2xl font-semibold">Add New Employee</h2>
          <button
            onClick={handleClose}
            className="text-white/60 hover:text-white transition"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {!invitationResult ? (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="block text-sm font-medium">First Name</label>
                <input
                  type="text"
                  required
                  value={formData.first_name}
                  onChange={(e) => setFormData({ ...formData, first_name: e.target.value })}
                  className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition"
                />
              </div>

              <div className="space-y-2">
                <label className="block text-sm font-medium">Last Name</label>
                <input
                  type="text"
                  required
                  value={formData.last_name}
                  onChange={(e) => setFormData({ ...formData, last_name: e.target.value })}
                  className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition"
                />
              </div>
            </div>

            <div className="space-y-2">
              <label className="block text-sm font-medium">Email</label>
              <input
                type="email"
                required
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition"
              />
            </div>

            <div className="space-y-2">
              <label className="block text-sm font-medium">Position</label>
              <select
                value={formData.position}
                onChange={(e) => setFormData({ ...formData, position: e.target.value as EmployeePosition })}
                className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition"
              >
                <option value="hvac_tech">HVAC Technician</option>
                <option value="apprentice">Apprentice</option>
                <option value="manager">Manager</option>
                <option value="secretary">Secretary</option>
                <option value="admin">Administrator</option>
              </select>
            </div>

            <div className="space-y-2">
              <label className="block text-sm font-medium">Reports To (Manager)</label>
              <select
                value={formData.reports_to}
                onChange={(e) => setFormData({ ...formData, reports_to: e.target.value })}
                className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition"
              >
                <option value="">None</option>
                {employees.map((emp) => (
                  <option key={emp.id} value={emp.id}>
                    {emp.first_name} {emp.last_name}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex justify-end gap-3 pt-4">
              <button
                type="button"
                onClick={handleClose}
                className="btn btn-outline"
                disabled={isSubmitting}
              >
                Cancel
              </button>
              <button
                type="submit"
                className="btn btn-primary"
                disabled={isSubmitting}
              >
                {isSubmitting ? "Creating..." : "Create Invitation"}
              </button>
            </div>
          </form>
        ) : (
          <div className="space-y-6">
            <div className="p-4 bg-green-500/20 border border-green-500/30 rounded-xl">
              <p className="text-green-300 font-medium mb-2">Invitation Created Successfully!</p>
              <p className="text-sm text-white/70">
                Share the following information with the new employee.
              </p>
            </div>

            <div className="space-y-4">
              <div className="space-y-2">
                <label className="block text-sm font-medium">Invitation Link</label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    readOnly
                    value={invitationResult.invite_link}
                    className="flex-1 px-4 py-3 bg-white/5 border border-white/10 rounded-xl focus:outline-none"
                  />
                  <button
                    onClick={() => copyToClipboard(invitationResult.invite_link, "Invitation link")}
                    className="btn btn-outline"
                  >
                    Copy
                  </button>
                </div>
              </div>

              <div className="space-y-2">
                <label className="block text-sm font-medium">Temporary Password</label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    readOnly
                    value={invitationResult.temporary_password}
                    className="flex-1 px-4 py-3 bg-white/5 border border-white/10 rounded-xl focus:outline-none"
                  />
                  <button
                    onClick={() => copyToClipboard(invitationResult.temporary_password, "Password")}
                    className="btn btn-outline"
                  >
                    Copy
                  </button>
                </div>
              </div>

              <div className="p-4 bg-blue-500/20 border border-blue-500/30 rounded-xl">
                <p className="text-sm text-white/80">
                  The employee should use the invitation link and temporary password to set up their account.
                  The invitation will expire in 7 days.
                </p>
              </div>
            </div>

            <div className="flex justify-end">
              <button onClick={handleClose} className="btn btn-primary">
                Done
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default function CEOSettingsPage() {
  const { employee, permissions } = useEmployeeAuth();
  const { showToast } = useToast();

  const [activeSection, setActiveSection] = useState<"company" | "payroll" | "notifications" | "security" | "employees">("company");
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);

  const [settings, setSettings] = useState<CompanySettings>({
    id: "",
    max_booking_advance_days: 90,
    min_booking_advance_hours: 24,
    allow_emergency_bookings: true,
    business_timezone: "America/New_York",
    emergency_phone: "",
    payroll_period_weeks: 2,
    payroll_start_day: 1,
    send_booking_confirmations: true,
    send_reminder_emails: true,
    reminder_hours_before: 24,
    require_password_change_days: 90,
    session_timeout_minutes: 60,
  });

  const [invitations, setInvitations] = useState<Invitation[]>([]);
  const [positionChanges, setPositionChanges] = useState<PositionChange[]>([]);

  // Check CEO access
  const isCEO = employee?.position === "ceo";

  useEffect(() => {
    if (!isCEO) {
      showToast("Access denied. CEO privileges required.", "error");
      return;
    }
    loadSettings();
    loadInvitations();
    loadPositionChanges();
  }, [isCEO]);

  async function loadSettings() {
    setIsLoading(true);
    try {
      const response = await fetch("/api/admin/settings");
      if (response.ok) {
        const data = await response.json();
        setSettings(data);
      } else {
        throw new Error("Failed to load settings");
      }
    } catch (error) {
      logger.error({ error: error.message || error, stack: error.stack }, 'Failed to load settings');
      showToast("Failed to load settings", "error");
    } finally {
      setIsLoading(false);
    }
  }

  async function loadInvitations() {
    try {
      const response = await fetch("/api/admin/employees/invite");
      if (response.ok) {
        const data = await response.json();
        setInvitations(data);
      }
    } catch (error) {
      logger.error({ error: error.message || error, stack: error.stack }, 'Failed to load invitations');
    }
  }

  async function loadPositionChanges() {
    try {
      const response = await fetch("/api/admin/employees/position");
      if (response.ok) {
        const data = await response.json();
        setPositionChanges(data.changes || []);
      }
    } catch (error) {
      logger.error({ error: error.message || error, stack: error.stack }, 'Failed to load position changes');
    }
  }

  const handleSave = async () => {
    setIsSaving(true);
    try {
      const response = await fetch("/api/admin/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(settings),
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || "Failed to update settings");
      }

      showToast("Settings updated successfully", "success");
    } catch (error: any) {
      showToast(error.message || "Failed to update settings", "error");
    } finally {
      setIsSaving(false);
    }
  };

  if (!isCEO) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <div className="text-6xl mb-4">🔒</div>
          <h2 className="text-2xl font-semibold mb-2">Access Denied</h2>
          <p className="text-white/60">This page is only accessible to the CEO.</p>
        </div>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="w-8 h-8 border-2 border-white/30 border-t-white rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-semibold">CEO Settings</h1>
        <p className="text-white/60 mt-1">
          Manage company-wide settings and configurations
        </p>
      </div>

      {/* Navigation Tabs */}
      <div className="flex gap-2 border-b border-white/10 overflow-x-auto">
        {[
          { id: "company", label: "Company Settings", icon: "🏢" },
          { id: "payroll", label: "Payroll", icon: "💰" },
          { id: "notifications", label: "Notifications", icon: "🔔" },
          { id: "security", label: "Security", icon: "🔒" },
          { id: "employees", label: "Employee Management", icon: "👥" },
        ].map((section) => (
          <button
            key={section.id}
            onClick={() => setActiveSection(section.id as any)}
            className={`px-6 py-3 font-medium transition border-b-2 whitespace-nowrap ${
              activeSection === section.id
                ? "border-blue-500 text-white"
                : "border-transparent text-white/60 hover:text-white"
            }`}
          >
            {section.icon} {section.label}
          </button>
        ))}
      </div>

      {/* Company Settings Section */}
      {activeSection === "company" && (
        <div className="space-y-6">
          <div className="glass rounded-xl2 p-6 space-y-6">
            <h2 className="text-xl font-semibold">Booking Settings</h2>

            <div className="space-y-2">
              <label className="block text-sm font-medium">
                Max Booking Advance Days: {settings.max_booking_advance_days} days
              </label>
              <input
                type="range"
                min="1"
                max="365"
                value={settings.max_booking_advance_days}
                onChange={(e) => setSettings({ ...settings, max_booking_advance_days: parseInt(e.target.value) })}
                className="w-full h-2 bg-white/10 rounded-lg appearance-none cursor-pointer accent-blue-500"
              />
              <div className="flex justify-between text-xs text-white/60">
                <span>1 day</span>
                <span>365 days</span>
              </div>
            </div>

            <div className="space-y-2">
              <label className="block text-sm font-medium">Minimum Booking Advance (hours)</label>
              <input
                type="number"
                min="0"
                max="168"
                value={settings.min_booking_advance_hours}
                onChange={(e) => setSettings({ ...settings, min_booking_advance_hours: parseInt(e.target.value) })}
                className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition"
              />
            </div>

            <label className="flex items-center justify-between p-4 bg-white/5 rounded-xl cursor-pointer">
              <div>
                <p className="font-medium">Allow Emergency Bookings</p>
                <p className="text-sm text-white/60">
                  Permit customers to book emergency services outside normal scheduling
                </p>
              </div>
              <input
                type="checkbox"
                checked={settings.allow_emergency_bookings}
                onChange={(e) => setSettings({ ...settings, allow_emergency_bookings: e.target.checked })}
                className="w-5 h-5 rounded"
              />
            </label>

            <div className="space-y-2">
              <label className="block text-sm font-medium">Business Timezone</label>
              <select
                value={settings.business_timezone}
                onChange={(e) => setSettings({ ...settings, business_timezone: e.target.value })}
                className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition"
              >
                {TIMEZONES.map((tz) => (
                  <option key={tz} value={tz}>
                    {tz}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-2">
              <label className="block text-sm font-medium">Emergency Phone Number</label>
              <input
                type="tel"
                value={settings.emergency_phone}
                onChange={(e) => setSettings({ ...settings, emergency_phone: e.target.value })}
                placeholder="(555) 123-4567"
                className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition"
              />
            </div>
          </div>
        </div>
      )}

      {/* Payroll Settings Section */}
      {activeSection === "payroll" && (
        <div className="glass rounded-xl2 p-6 space-y-6">
          <h2 className="text-xl font-semibold">Payroll Configuration</h2>

          <div className="space-y-2">
            <label className="block text-sm font-medium mb-3">Payroll Period</label>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              {[1, 2, 3, 4].map((weeks) => (
                <button
                  key={weeks}
                  onClick={() => setSettings({ ...settings, payroll_period_weeks: weeks as any })}
                  className={`p-4 rounded-xl border-2 transition ${
                    settings.payroll_period_weeks === weeks
                      ? "border-blue-500 bg-blue-500/10"
                      : "border-white/10 hover:border-white/20"
                  }`}
                >
                  <div className="text-2xl font-bold mb-1">{weeks}</div>
                  <div className="text-sm text-white/60">
                    Week{weeks > 1 ? "s" : ""}
                  </div>
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <label className="block text-sm font-medium">Payroll Start Day</label>
            <select
              value={settings.payroll_start_day}
              onChange={(e) => setSettings({ ...settings, payroll_start_day: parseInt(e.target.value) })}
              className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition"
            >
              {DAYS_OF_WEEK.map((day, index) => (
                <option key={index} value={index}>
                  {day}
                </option>
              ))}
            </select>
          </div>

          <div className="p-4 bg-blue-500/20 border border-blue-500/30 rounded-xl">
            <p className="text-sm text-white/80">
              Current Configuration: Payroll runs every {settings.payroll_period_weeks} week
              {settings.payroll_period_weeks > 1 ? "s" : ""}, starting on {DAYS_OF_WEEK[settings.payroll_start_day]}
            </p>
          </div>
        </div>
      )}

      {/* Notification Settings Section */}
      {activeSection === "notifications" && (
        <div className="glass rounded-xl2 p-6 space-y-6">
          <h2 className="text-xl font-semibold">Notification Preferences</h2>

          <label className="flex items-center justify-between p-4 bg-white/5 rounded-xl cursor-pointer">
            <div>
              <p className="font-medium">Send Booking Confirmations</p>
              <p className="text-sm text-white/60">
                Automatically send confirmation emails when bookings are created
              </p>
            </div>
            <input
              type="checkbox"
              checked={settings.send_booking_confirmations}
              onChange={(e) => setSettings({ ...settings, send_booking_confirmations: e.target.checked })}
              className="w-5 h-5 rounded"
            />
          </label>

          <label className="flex items-center justify-between p-4 bg-white/5 rounded-xl cursor-pointer">
            <div>
              <p className="font-medium">Send Reminder Emails</p>
              <p className="text-sm text-white/60">
                Send reminder emails to customers before appointments
              </p>
            </div>
            <input
              type="checkbox"
              checked={settings.send_reminder_emails}
              onChange={(e) => setSettings({ ...settings, send_reminder_emails: e.target.checked })}
              className="w-5 h-5 rounded"
            />
          </label>

          {settings.send_reminder_emails && (
            <div className="space-y-2 ml-4">
              <label className="block text-sm font-medium">Reminder Hours Before Appointment</label>
              <input
                type="number"
                min="1"
                max="168"
                value={settings.reminder_hours_before}
                onChange={(e) => setSettings({ ...settings, reminder_hours_before: parseInt(e.target.value) })}
                className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition"
              />
            </div>
          )}
        </div>
      )}

      {/* Security Settings Section */}
      {activeSection === "security" && (
        <div className="glass rounded-xl2 p-6 space-y-6">
          <h2 className="text-xl font-semibold">Security Configuration</h2>

          <div className="space-y-2">
            <label className="block text-sm font-medium">
              Require Password Change Every (days)
            </label>
            <input
              type="number"
              min="0"
              max="365"
              value={settings.require_password_change_days}
              onChange={(e) => setSettings({ ...settings, require_password_change_days: parseInt(e.target.value) })}
              className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition"
            />
            <p className="text-sm text-white/60">Set to 0 to disable forced password changes</p>
          </div>

          <div className="space-y-2">
            <label className="block text-sm font-medium">Session Timeout (minutes)</label>
            <input
              type="number"
              min="5"
              max="480"
              value={settings.session_timeout_minutes}
              onChange={(e) => setSettings({ ...settings, session_timeout_minutes: parseInt(e.target.value) })}
              className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition"
            />
            <p className="text-sm text-white/60">
              Users will be logged out after this period of inactivity
            </p>
          </div>

          <div className="p-4 bg-yellow-500/20 border border-yellow-500/30 rounded-xl">
            <p className="text-sm text-white/80">
              Security settings affect all employees. Changes take effect immediately.
            </p>
          </div>
        </div>
      )}

      {/* Employee Management Section */}
      {activeSection === "employees" && (
        <div className="space-y-6">
          {/* Add Employee Button */}
          <div className="flex justify-end">
            <button
              onClick={() => setIsModalOpen(true)}
              className="btn btn-primary"
            >
              + Add New Employee
            </button>
          </div>

          {/* Pending Invitations */}
          <div className="glass rounded-xl2 p-6">
            <h3 className="text-xl font-semibold mb-4">Pending Invitations</h3>
            {invitations.length === 0 ? (
              <div className="text-center py-8 text-white/60">
                No pending invitations
              </div>
            ) : (
              <div className="space-y-3">
                {invitations.map((invitation) => (
                  <div
                    key={invitation.id}
                    className="glass rounded-xl p-4 flex items-center justify-between"
                  >
                    <div className="flex-1">
                      <p className="font-medium">
                        {invitation.first_name} {invitation.last_name}
                      </p>
                      <p className="text-sm text-white/60">{invitation.email}</p>
                      <p className="text-sm text-white/60">
                        Position: {POSITION_LABELS[invitation.position as EmployeePosition]} •
                        Status: <span className={`font-medium ${
                          invitation.status === "pending" ? "text-yellow-400" :
                          invitation.status === "accepted" ? "text-green-400" :
                          "text-red-400"
                        }`}>
                          {invitation.status}
                        </span>
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm text-white/60">
                        Invited {new Date(invitation.invited_at).toLocaleDateString()}
                      </p>
                      <p className="text-sm text-white/60">
                        Expires {new Date(invitation.expires_at).toLocaleDateString()}
                      </p>
                      {invitation.invited_by && (
                        <p className="text-xs text-white/40">
                          By {invitation.invited_by.first_name} {invitation.invited_by.last_name}
                        </p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Position Change History */}
          <div className="glass rounded-xl2 p-6">
            <h3 className="text-xl font-semibold mb-4">Recent Position Changes</h3>
            {positionChanges.length === 0 ? (
              <div className="text-center py-8 text-white/60">
                No recent position changes
              </div>
            ) : (
              <div className="space-y-3">
                {positionChanges.slice(0, 10).map((change) => (
                  <div
                    key={change.id}
                    className="glass rounded-xl p-4"
                  >
                    <div className="flex items-start justify-between">
                      <div>
                        <p className="font-medium">{change.employee_name}</p>
                        <p className="text-sm text-white/80">
                          <span className="text-red-400">
                            {POSITION_LABELS[change.old_position as EmployeePosition]}
                          </span>
                          {" → "}
                          <span className="text-green-400">
                            {POSITION_LABELS[change.new_position as EmployeePosition]}
                          </span>
                        </p>
                        {change.reason && (
                          <p className="text-sm text-white/60 mt-1">Reason: {change.reason}</p>
                        )}
                      </div>
                      <div className="text-right">
                        <p className="text-sm text-white/60">
                          {new Date(change.changed_at).toLocaleDateString()}
                        </p>
                        <p className="text-xs text-white/40">
                          By {change.changed_by_name}
                        </p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Save Button */}
      {activeSection !== "employees" && (
        <div className="flex justify-end">
          <button
            onClick={handleSave}
            disabled={isSaving}
            className="btn btn-primary"
          >
            {isSaving ? "Saving..." : "Save Changes"}
          </button>
        </div>
      )}

      {/* Add Employee Modal */}
      <AddEmployeeModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSuccess={() => {
          loadInvitations();
        }}
      />
    </div>
  );
}
