"use client";

import { useState, useEffect } from "react";
import { useEmployeeAuth } from "@/contexts/EmployeeAuthContext";
import { useToast } from "@/components/Toast";
import { POSITION_LABELS } from "@/types/employee";
import { US_STATES } from "@/lib/constants";
import { applyTheme, getStoredTheme, listenForSystemThemeChanges } from "@/utils/theme";
import type { ThemeMode } from "@/utils/theme";

export default function SettingsPage() {
  const { employee, refreshSession } = useEmployeeAuth();
  const { showToast } = useToast();
  const [activeTab, setActiveTab] = useState<"profile" | "security" | "appearance" | "notifications">("profile");
  const [isLoading, setIsLoading] = useState(false);

  const [profileForm, setProfileForm] = useState({
    first_name: "",
    last_name: "",
    email: "",
    phone: "",
    address_line1: "",
    address_line2: "",
    city: "",
    state: "",
    zip: "",
  });

  const [securityForm, setSecurityForm] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });

  const [showPasswords, setShowPasswords] = useState({
    current: false,
    new: false,
    confirm: false,
  });

  const [emailChangeState, setEmailChangeState] = useState({
    newEmail: "",
    otp: "",
    step: "input" as "input" | "verify",
    isLoading: false,
  });

  const [theme, setTheme] = useState<ThemeMode>("system");

  useEffect(() => {
    if (employee) {
      setProfileForm({
        first_name: employee.first_name,
        last_name: employee.last_name,
        email: employee.email,
        phone: employee.phone,
        address_line1: employee.address_line1 || "",
        address_line2: employee.address_line2 || "",
        city: employee.city || "",
        state: employee.state || "",
        zip: employee.zip || "",
      });
      const stored = getStoredTheme();
      if (stored) {
        setTheme(stored);
      } else if (employee.theme) {
        setTheme(employee.theme as ThemeMode);
      } else {
        setTheme("system");
      }
    }
  }, [employee]);

  useEffect(() => {
    const stored = getStoredTheme();
    applyTheme(stored ?? theme);
    return listenForSystemThemeChanges();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleProfileSave = async () => {
    setIsLoading(true);
    try {
      // API call would go here
      showToast("Profile updated successfully", "success");
      await refreshSession();
    } catch (error) {
      showToast("Failed to update profile", "error");
    } finally {
      setIsLoading(false);
    }
  };

  // Password validation
  const validatePassword = (password: string) => {
    return {
      minLength: password.length >= 8,
      hasUppercase: /[A-Z]/.test(password),
      hasLowercase: /[a-z]/.test(password),
      hasNumber: /\d/.test(password),
      hasSpecial: /[!@#$%^&*(),.?":{}|<>]/.test(password),
    };
  };

  const passwordRequirements = validatePassword(securityForm.newPassword);
  const isPasswordValid = Object.values(passwordRequirements).every(Boolean);
  const passwordsMatch = securityForm.newPassword && securityForm.newPassword === securityForm.confirmPassword;

  const handlePasswordChange = async () => {
    if (!securityForm.currentPassword) {
      showToast("Please enter your current password", "error");
      return;
    }

    if (!isPasswordValid) {
      showToast("Password does not meet all requirements", "error");
      return;
    }

    if (!passwordsMatch) {
      showToast("Passwords do not match", "error");
      return;
    }

    setIsLoading(true);
    try {
      const response = await fetch("/api/auth/change-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          current_password: securityForm.currentPassword,
          new_password: securityForm.newPassword,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Failed to change password");
      }

      showToast("Password changed successfully", "success");
      setSecurityForm({ currentPassword: "", newPassword: "", confirmPassword: "" });
    } catch (error: any) {
      showToast(error.message || "Failed to change password", "error");
    } finally {
      setIsLoading(false);
    }
  };

  const handleThemeChange = async (newTheme: ThemeMode) => {
    setTheme(newTheme);
    applyTheme(newTheme);
    try {
      // TODO: Persist theme preference through API when backend is available
      showToast("Theme preference updated", "success");
    } catch (error) {
      showToast("Failed to update theme", "error");
    }
  };

  const handleRequestEmailOTP = async () => {
    if (!emailChangeState.newEmail) {
      showToast("Please enter a new email address", "error");
      return;
    }

    // Validate email format - only allow alphanumeric and period
    const emailRegex = /^[a-zA-Z0-9.]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
    if (!emailRegex.test(emailChangeState.newEmail)) {
      showToast("Email can only contain letters, numbers, and periods", "error");
      return;
    }

    // Check if email ends with @2seasons.com
    if (!emailChangeState.newEmail.endsWith('@2seasons.com')) {
      showToast("Email must be a @2seasons.com address", "error");
      return;
    }

    // Check if email is the same as current
    if (emailChangeState.newEmail === employee?.email) {
      showToast("New email must be different from current email", "error");
      return;
    }

    setEmailChangeState({ ...emailChangeState, isLoading: true });
    try {
      const response = await fetch("/api/employee/request-email-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ new_email: emailChangeState.newEmail }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Failed to send verification code");
      }

      showToast(`Verification code sent to ${employee?.phone || employee?.email}`, "success");
      setEmailChangeState({ ...emailChangeState, step: "verify", isLoading: false });
    } catch (error: any) {
      showToast(error.message || "Failed to send verification code", "error");
      setEmailChangeState({ ...emailChangeState, isLoading: false });
    }
  };

  const handleVerifyEmailOTP = async () => {
    if (!emailChangeState.otp) {
      showToast("Please enter the verification code", "error");
      return;
    }

    setEmailChangeState({ ...emailChangeState, isLoading: true });
    try {
      const response = await fetch("/api/employee/verify-email-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          new_email: emailChangeState.newEmail,
          otp: emailChangeState.otp,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Failed to verify code");
      }

      showToast("Email updated successfully!", "success");
      setEmailChangeState({ newEmail: "", otp: "", step: "input", isLoading: false });
      await refreshSession();
    } catch (error: any) {
      showToast(error.message || "Failed to verify code", "error");
      setEmailChangeState({ ...emailChangeState, isLoading: false });
    }
  };

  const handleCancelEmailChange = () => {
    setEmailChangeState({ newEmail: "", otp: "", step: "input", isLoading: false });
  };

  if (!employee) return null;

  const initials = `${employee.first_name[0]}${employee.last_name[0]}`.toUpperCase();

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Header */}
      <div className="text-center">
        <h1 className="text-3xl font-bold">Settings</h1>
        <p className="text-white/70 mt-2">
          Manage your account and preferences
        </p>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 border-b border-white/10 overflow-x-auto justify-center">
        {[
          { id: "profile", label: "Profile" },
          { id: "security", label: "Security" },
          { id: "appearance", label: "Appearance" },
          { id: "notifications", label: "Notifications" },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id as any)}
            className={`px-6 py-3 font-medium transition border-b-2 whitespace-nowrap ${
              activeTab === tab.id
                ? "border-blue-500 text-white"
                : "border-transparent text-white/60 hover:text-white"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Profile Tab */}
      {activeTab === "profile" && (
        <div className="space-y-6">
          {/* Profile Picture */}
          <div className="glass rounded-xl2 p-8">
            <h2 className="text-xl font-semibold mb-5">Profile Picture</h2>
            <div className="flex items-center gap-6">
              {employee.profile_picture_url ? (
                <img
                  src={employee.profile_picture_url}
                  alt="Profile"
                  className="w-24 h-24 rounded-full object-cover"
                />
              ) : (
                <div className="w-24 h-24 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center text-3xl font-semibold">
                  {initials}
                </div>
              )}
              <div>
                <button className="px-4 py-2 bg-white/5 hover:bg-white/10 border border-white/20 rounded-xl text-white font-medium transition-all mb-2">
                  Upload Photo
                </button>
                <p className="text-sm text-white/60">
                  JPG, PNG or GIF. Max size 2MB.
                </p>
              </div>
            </div>
          </div>

          {/* Personal Information */}
          <div className="glass rounded-xl2 p-8 space-y-5">
            <h2 className="text-xl font-semibold">Personal Information</h2>

            <div className="space-y-2">
              <label className="block text-sm font-medium text-white/90">First Name</label>
              <input
                type="text"
                value={profileForm.first_name}
                onChange={(e) => setProfileForm({ ...profileForm, first_name: e.target.value })}
                className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-xl text-white placeholder:text-white/40 focus:outline-none focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500/50 transition-all"
              />
            </div>

            <div className="space-y-2">
              <label className="block text-sm font-medium text-white/90">Last Name</label>
              <input
                type="text"
                value={profileForm.last_name}
                onChange={(e) => setProfileForm({ ...profileForm, last_name: e.target.value })}
                className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-xl text-white placeholder:text-white/40 focus:outline-none focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500/50 transition-all"
              />
            </div>

            <div className="space-y-2">
              <label className="block text-sm font-medium text-white/90">Email</label>
              <div className="relative">
                <input
                  type="email"
                  value={profileForm.email}
                  disabled
                  className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-xl text-white opacity-60 cursor-not-allowed"
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 px-3 py-1 text-xs bg-blue-500/20 text-blue-400 rounded-lg">
                  Verified
                </span>
              </div>
              <p className="text-xs text-white/60">
                To change your email, use the "Change Email" section below
              </p>
            </div>

            <div className="space-y-2">
              <label className="block text-sm font-medium text-white/90">Phone</label>
              <input
                type="tel"
                value={profileForm.phone}
                onChange={(e) => {
                  // Format phone as user types: +1 (XXX) XXX-XXXX
                  let value = e.target.value.replace(/\D/g, '');
                  if (value.startsWith('1')) value = value.substring(1);
                  if (value.length <= 10) {
                    let formatted = '+1 ';
                    if (value.length > 0) formatted += '(' + value.substring(0, 3);
                    if (value.length >= 4) formatted += ') ' + value.substring(3, 6);
                    if (value.length >= 7) formatted += '-' + value.substring(6, 10);
                    setProfileForm({ ...profileForm, phone: formatted });
                  }
                }}
                placeholder="+1 (815) 245-8255"
                className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-xl text-white placeholder:text-white/40 focus:outline-none focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500/50 transition-all"
              />
            </div>

            <div className="pt-4 border-t border-white/10">
              <p className="text-sm text-white/60 mb-1">Position</p>
              <p className="font-semibold">{POSITION_LABELS[employee.position]}</p>
            </div>

            <div className="flex justify-end pt-6 border-t border-white/10">
              <button
                onClick={handleProfileSave}
                disabled={isLoading}
                className="w-full sm:w-auto px-6 py-3 bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-500 hover:to-blue-600 text-white font-semibold rounded-xl transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed shadow-lg shadow-blue-500/25"
              >
                {isLoading ? "Saving..." : "Save Changes"}
              </button>
            </div>
          </div>

          {/* Change Email with 2FA */}
          <div className="glass rounded-xl2 p-8 space-y-5">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-semibold">Change Email</h2>
              <div className="flex items-center gap-2 text-sm text-white/60">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                </svg>
                <span>Requires Verification</span>
              </div>
            </div>

            {emailChangeState.step === "input" ? (
              <>
                <div className="p-4 bg-blue-500/10 border border-blue-500/30 rounded-lg">
                  <p className="text-sm text-blue-200">
                    For security, we'll send a verification code to {employee.phone ? "your registered phone number" : "your current email address"} to confirm this change.
                  </p>
                </div>

                <div className="space-y-2">
                  <label className="block text-sm font-medium text-white/90">Current Email</label>
                  <input
                    type="email"
                    value={employee.email}
                    disabled
                    className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-xl text-white opacity-60 cursor-not-allowed"
                  />
                </div>

                <div className="space-y-2">
                  <label className="block text-sm font-medium text-white/90">New Email Address</label>
                  <div className="relative">
                    <input
                      type="email"
                      value={emailChangeState.newEmail}
                      onChange={(e) => setEmailChangeState({ ...emailChangeState, newEmail: e.target.value })}
                      placeholder="username"
                      className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-xl text-white placeholder:text-white/40 focus:outline-none focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500/50 transition-all"
                    />
                    <div className="absolute right-4 top-1/2 -translate-y-1/2 text-white/40 pointer-events-none">
                      @2seasons.com
                    </div>
                  </div>
                  <p className="text-xs text-white/60">Only letters, numbers, and periods allowed before @2seasons.com</p>
                </div>

                <div className="flex justify-end pt-4">
                  <button
                    onClick={handleRequestEmailOTP}
                    disabled={emailChangeState.isLoading || !emailChangeState.newEmail}
                    className="w-full sm:w-auto px-6 py-3 bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-500 hover:to-blue-600 text-white font-semibold rounded-xl transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed shadow-lg shadow-blue-500/25"
                  >
                    {emailChangeState.isLoading ? (
                      <div className="flex items-center gap-2">
                        <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                        <span>Sending Code...</span>
                      </div>
                    ) : (
                      "Send Verification Code"
                    )}
                  </button>
                </div>
              </>
            ) : (
              <>
                <div className="p-4 bg-blue-500/10 border border-blue-500/30 rounded-lg">
                  <p className="text-sm text-blue-200">
                    We've sent a 6-digit verification code to {employee.phone ? `***-***-${employee.phone.slice(-4)}` : employee.email}.
                    Please enter it below to complete the email change.
                  </p>
                </div>

                <div className="space-y-2">
                  <label className="block text-sm font-medium text-white/90">New Email</label>
                  <input
                    type="email"
                    value={emailChangeState.newEmail}
                    disabled
                    className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-xl text-white opacity-60 cursor-not-allowed"
                  />
                </div>

                <div className="space-y-2">
                  <label className="block text-sm font-medium text-white/90">Verification Code</label>
                  <input
                    type="text"
                    value={emailChangeState.otp}
                    onChange={(e) => setEmailChangeState({ ...emailChangeState, otp: e.target.value.replace(/\D/g, '').slice(0, 6) })}
                    placeholder="Enter 6-digit code"
                    maxLength={6}
                    className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-xl text-white placeholder:text-white/40 focus:outline-none focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500/50 transition-all text-center text-2xl tracking-widest"
                  />
                </div>

                <div className="flex gap-3 pt-4">
                  <button
                    onClick={handleCancelEmailChange}
                    disabled={emailChangeState.isLoading}
                    className="flex-1 px-4 py-3 bg-white/5 hover:bg-white/10 border border-white/20 rounded-xl text-white font-medium transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleVerifyEmailOTP}
                    disabled={emailChangeState.isLoading || emailChangeState.otp.length !== 6}
                    className="flex-1 px-4 py-3 bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-500 hover:to-blue-600 text-white font-semibold rounded-xl transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed shadow-lg shadow-blue-500/25"
                  >
                    {emailChangeState.isLoading ? (
                      <div className="flex items-center justify-center gap-2">
                        <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                        <span>Verifying...</span>
                      </div>
                    ) : (
                      "Verify & Update Email"
                    )}
                  </button>
                </div>

                <button
                  onClick={handleRequestEmailOTP}
                  disabled={emailChangeState.isLoading}
                  className="text-sm text-blue-400 hover:text-blue-300 transition w-full text-center"
                >
                  Didn't receive the code? Resend
                </button>
              </>
            )}
          </div>

          {/* Address */}
          <div className="glass rounded-xl2 p-8 space-y-5">
            <h2 className="text-xl font-semibold">Address</h2>

            <div className="space-y-2">
              <label className="block text-sm font-medium text-white/90">Address Line 1</label>
              <input
                type="text"
                value={profileForm.address_line1}
                onChange={(e) => setProfileForm({ ...profileForm, address_line1: e.target.value })}
                className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-xl text-white placeholder:text-white/40 focus:outline-none focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500/50 transition-all"
                placeholder="123 Main Street"
              />
            </div>

            <div className="space-y-2">
              <label className="block text-sm font-medium text-white/90">Address Line 2 <span className="text-white/50 font-normal">(Optional)</span></label>
              <input
                type="text"
                value={profileForm.address_line2}
                onChange={(e) => setProfileForm({ ...profileForm, address_line2: e.target.value })}
                className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-xl text-white placeholder:text-white/40 focus:outline-none focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500/50 transition-all"
                placeholder="Apt, Suite, Unit, etc."
              />
            </div>

            <div className="space-y-2">
              <label className="block text-sm font-medium text-white/90">City</label>
              <input
                type="text"
                value={profileForm.city}
                onChange={(e) => setProfileForm({ ...profileForm, city: e.target.value })}
                className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-xl text-white placeholder:text-white/40 focus:outline-none focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500/50 transition-all"
                placeholder="City"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="block text-sm font-medium text-white/90">State</label>
                <select
                  value={profileForm.state}
                  onChange={(e) => setProfileForm({ ...profileForm, state: e.target.value })}
                  className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-xl text-white focus:outline-none focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500/50 transition-all"
                >
                  <option value="" className="bg-gray-900">Select State</option>
                  {US_STATES.map((state) => (
                    <option key={state.value} value={state.value} className="bg-gray-900">
                      {state.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-2">
                <label className="block text-sm font-medium text-white/90">ZIP Code</label>
                <input
                  type="text"
                  value={profileForm.zip}
                  onChange={(e) => setProfileForm({ ...profileForm, zip: e.target.value })}
                  maxLength={5}
                  className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-xl text-white placeholder:text-white/40 focus:outline-none focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500/50 transition-all"
                  placeholder="60614"
                />
              </div>
            </div>

            <div className="flex justify-end pt-6 border-t border-white/10">
              <button
                onClick={handleProfileSave}
                disabled={isLoading}
                className="w-full sm:w-auto px-6 py-3 bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-500 hover:to-blue-600 text-white font-semibold rounded-xl transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed shadow-lg shadow-blue-500/25"
              >
                {isLoading ? "Saving..." : "Save Address"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Security Tab */}
      {activeTab === "security" && (
        <div className="glass rounded-xl2 p-8 space-y-5">
          <div className="space-y-2">
            <h2 className="text-xl font-semibold">Change Password</h2>
            <p className="text-sm text-white/60">
              Create a strong password to keep your account secure
            </p>
          </div>

          {/* Current Password */}
          <div className="space-y-2">
            <label className="block text-sm font-medium text-white/90">Current Password</label>
            <div className="relative">
              <input
                type={showPasswords.current ? "text" : "password"}
                value={securityForm.currentPassword}
                onChange={(e) => setSecurityForm({ ...securityForm, currentPassword: e.target.value })}
                className="w-full px-4 py-3 pr-12 bg-white/10 border border-white/20 rounded-xl text-white placeholder:text-white/40 focus:outline-none focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500/50 transition-all"
                placeholder="Enter current password"
              />
              <button
                type="button"
                onClick={() => setShowPasswords({ ...showPasswords, current: !showPasswords.current })}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-white/60 hover:text-white transition"
              >
                {showPasswords.current ? (
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                  </svg>
                ) : (
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21" />
                  </svg>
                )}
              </button>
            </div>
          </div>

          {/* New Password */}
          <div className="space-y-2">
            <label className="block text-sm font-medium text-white/90">New Password</label>
            <div className="relative">
              <input
                type={showPasswords.new ? "text" : "password"}
                value={securityForm.newPassword}
                onChange={(e) => setSecurityForm({ ...securityForm, newPassword: e.target.value })}
                className="w-full px-4 py-3 pr-12 bg-white/10 border border-white/20 rounded-xl text-white placeholder:text-white/40 focus:outline-none focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500/50 transition-all"
                placeholder="Enter new password"
              />
              <button
                type="button"
                onClick={() => setShowPasswords({ ...showPasswords, new: !showPasswords.new })}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-white/60 hover:text-white transition"
              >
                {showPasswords.new ? (
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                  </svg>
                ) : (
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21" />
                  </svg>
                )}
              </button>
            </div>

            {/* Password Requirements */}
            {securityForm.newPassword && (
              <div className="mt-3 p-4 bg-white/5 rounded-xl space-y-2">
                <p className="text-sm font-medium text-white/80 mb-3">Password Requirements:</p>
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    {passwordRequirements.minLength ? (
                      <svg className="w-5 h-5 text-green-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                      </svg>
                    ) : (
                      <svg className="w-5 h-5 text-white/30" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                      </svg>
                    )}
                    <span className={`text-sm ${passwordRequirements.minLength ? "text-green-400" : "text-white/60"}`}>
                      At least 8 characters
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    {passwordRequirements.hasUppercase ? (
                      <svg className="w-5 h-5 text-green-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                      </svg>
                    ) : (
                      <svg className="w-5 h-5 text-white/30" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                      </svg>
                    )}
                    <span className={`text-sm ${passwordRequirements.hasUppercase ? "text-green-400" : "text-white/60"}`}>
                      One uppercase letter (A-Z)
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    {passwordRequirements.hasLowercase ? (
                      <svg className="w-5 h-5 text-green-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                      </svg>
                    ) : (
                      <svg className="w-5 h-5 text-white/30" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                      </svg>
                    )}
                    <span className={`text-sm ${passwordRequirements.hasLowercase ? "text-green-400" : "text-white/60"}`}>
                      One lowercase letter (a-z)
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    {passwordRequirements.hasNumber ? (
                      <svg className="w-5 h-5 text-green-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                      </svg>
                    ) : (
                      <svg className="w-5 h-5 text-white/30" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                      </svg>
                    )}
                    <span className={`text-sm ${passwordRequirements.hasNumber ? "text-green-400" : "text-white/60"}`}>
                      One number (0-9)
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    {passwordRequirements.hasSpecial ? (
                      <svg className="w-5 h-5 text-green-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                      </svg>
                    ) : (
                      <svg className="w-5 h-5 text-white/30" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                      </svg>
                    )}
                    <span className={`text-sm ${passwordRequirements.hasSpecial ? "text-green-400" : "text-white/60"}`}>
                      One special character (!@#$%^&*)
                    </span>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Confirm Password */}
          <div className="space-y-2">
            <label className="block text-sm font-medium text-white/90">Confirm New Password</label>
            <div className="relative">
              <input
                type={showPasswords.confirm ? "text" : "password"}
                value={securityForm.confirmPassword}
                onChange={(e) => setSecurityForm({ ...securityForm, confirmPassword: e.target.value })}
                className="w-full px-4 py-3 pr-12 bg-white/10 border border-white/20 rounded-xl text-white placeholder:text-white/40 focus:outline-none focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500/50 transition-all"
                placeholder="Re-enter new password"
              />
              <button
                type="button"
                onClick={() => setShowPasswords({ ...showPasswords, confirm: !showPasswords.confirm })}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-white/60 hover:text-white transition"
              >
                {showPasswords.confirm ? (
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                  </svg>
                ) : (
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21" />
                  </svg>
                )}
              </button>
            </div>

            {/* Password Match Indicator */}
            {securityForm.confirmPassword && (
              <div className={`flex items-center gap-2 mt-2 ${passwordsMatch ? "text-green-400" : "text-red-400"}`}>
                {passwordsMatch ? (
                  <>
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                    </svg>
                    <span className="text-sm">Passwords match</span>
                  </>
                ) : (
                  <>
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                    <span className="text-sm">Passwords do not match</span>
                  </>
                )}
              </div>
            )}
          </div>

          {/* Submit Button */}
          <div className="flex justify-end pt-6 border-t border-white/10">
            <button
              onClick={handlePasswordChange}
              disabled={isLoading || !isPasswordValid || !passwordsMatch || !securityForm.currentPassword}
              className="w-full sm:w-auto px-6 py-3 bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-500 hover:to-blue-600 text-white font-semibold rounded-xl transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed shadow-lg shadow-blue-500/25"
            >
              {isLoading ? (
                <div className="flex items-center gap-2">
                  <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  Changing Password...
                </div>
              ) : (
                "Change Password"
              )}
            </button>
          </div>
        </div>
      )}

      {/* Appearance Tab */}
      {activeTab === "appearance" && (
        <div className="glass rounded-xl2 p-8 space-y-5">
          <h2 className="text-xl font-semibold">Theme</h2>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <button
              onClick={() => handleThemeChange("light")}
              className={`p-6 rounded-xl border-2 transition ${
                theme === "light"
                  ? "border-blue-500 bg-blue-500/10"
                  : "border-white/10 hover:border-white/20"
              }`}
            >
              <div className="text-4xl mb-3">☀️</div>
              <h3 className="font-semibold mb-1">Light</h3>
              <p className="text-sm text-white/60">Always use light theme</p>
            </button>

            <button
              onClick={() => handleThemeChange("dark")}
              className={`p-6 rounded-xl border-2 transition ${
                theme === "dark"
                  ? "border-blue-500 bg-blue-500/10"
                  : "border-white/10 hover:border-white/20"
              }`}
            >
              <div className="text-4xl mb-3">🌙</div>
              <h3 className="font-semibold mb-1">Dark</h3>
              <p className="text-sm text-white/60">Always use dark theme</p>
            </button>

            <button
              onClick={() => handleThemeChange("system")}
              className={`p-6 rounded-xl border-2 transition ${
                theme === "system"
                  ? "border-blue-500 bg-blue-500/10"
                  : "border-white/10 hover:border-white/20"
              }`}
            >
              <div className="text-4xl mb-3">💻</div>
              <h3 className="font-semibold mb-1">System</h3>
              <p className="text-sm text-white/60">Match system settings</p>
            </button>
          </div>
        </div>
      )}

      {/* Notifications Tab */}
      {activeTab === "notifications" && (
        <div className="glass rounded-xl2 p-8 space-y-5">
          <h2 className="text-xl font-semibold">Notification Preferences</h2>

          <div className="space-y-4">
            <label className="flex items-center justify-between p-4 bg-white/10 border border-white/20 rounded-xl cursor-pointer hover:bg-white/[0.15] transition-all">
              <div>
                <p className="font-medium">Email Notifications</p>
                <p className="text-sm text-white/60">Receive notifications via email</p>
              </div>
              <input type="checkbox" defaultChecked className="w-5 h-5 rounded" />
            </label>

            <label className="flex items-center justify-between p-4 bg-white/10 border border-white/20 rounded-xl cursor-pointer hover:bg-white/[0.15] transition-all">
              <div>
                <p className="font-medium">SMS Notifications</p>
                <p className="text-sm text-white/60">Receive notifications via text message</p>
              </div>
              <input type="checkbox" className="w-5 h-5 rounded" />
            </label>

            <label className="flex items-center justify-between p-4 bg-white/10 border border-white/20 rounded-xl cursor-pointer hover:bg-white/[0.15] transition-all">
              <div>
                <p className="font-medium">Booking Reminders</p>
                <p className="text-sm text-white/60">Get reminded of upcoming appointments</p>
              </div>
              <input type="checkbox" defaultChecked className="w-5 h-5 rounded" />
            </label>

            <label className="flex items-center justify-between p-4 bg-white/10 border border-white/20 rounded-xl cursor-pointer hover:bg-white/[0.15] transition-all">
              <div>
                <p className="font-medium">Team Updates</p>
                <p className="text-sm text-white/60">Stay informed about team changes</p>
              </div>
              <input type="checkbox" defaultChecked className="w-5 h-5 rounded" />
            </label>
          </div>

          <div className="flex justify-end pt-6 border-t border-white/10">
            <button className="w-full sm:w-auto px-6 py-3 bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-500 hover:to-blue-600 text-white font-semibold rounded-xl transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed shadow-lg shadow-blue-500/25">
              Save Preferences
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
