"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { useCustomerAuth } from "@/contexts/CustomerAuthContext";
import { useToast } from "@/components/Toast";
import { useAnnouncer, useAutoFocus } from "@/hooks/useAccessibility";

export default function CustomerRegisterPage() {
  const router = useRouter();
  const { register, isAuthenticated } = useCustomerAuth();
  const { showToast } = useToast();
  const { announceError, announceSuccess, announceLoading } = useAnnouncer();
  const [isLoading, setIsLoading] = useState(false);
  const [formData, setFormData] = useState({
    firstName: "",
    lastName: "",
    email: "",
    phone: "",
    password: "",
    confirmPassword: "",
    address: "",
    city: "",
    state: "",
    zip: "",
  });
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const firstNameInputRef = useAutoFocus<HTMLInputElement>(true, 100);
  const inputClasses = (hasError: boolean) =>
    `w-full px-4 py-3 rounded-2xl border text-base transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-white dark:focus-visible:ring-offset-0 ${
      hasError
        ? "border-rose-400/80 bg-white dark:bg-gray-900 focus-visible:ring-rose-300/70 dark:border-rose-300/60"
        : "border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900 focus-visible:ring-blue-400/60"
    } text-gray-900 dark:text-white placeholder:text-gray-400 dark:placeholder:text-gray-500 disabled:opacity-60 disabled:cursor-not-allowed`;

  // Redirect if already authenticated
  useEffect(() => {
    if (isAuthenticated) {
      router.push("/customer/dashboard");
    }
  }, [isAuthenticated, router]);

  // Announce loading state changes
  useEffect(() => {
    announceLoading(isLoading, "creating account");
  }, [isLoading, announceLoading]);

  const validateForm = () => {
    const errors: Record<string, string> = {};

    if (!formData.firstName.trim()) errors.firstName = "First name is required";
    if (!formData.lastName.trim()) errors.lastName = "Last name is required";
    if (!formData.email.trim()) {
      errors.email = "Email is required";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      errors.email = "Invalid email address";
    }
    if (!formData.phone.trim()) errors.phone = "Phone number is required";
    if (!formData.password) {
      errors.password = "Password is required";
    } else if (formData.password.length < 8) {
      errors.password = "Password must be at least 8 characters";
    }
    if (formData.password !== formData.confirmPassword) {
      errors.confirmPassword = "Passwords do not match";
    }
    if (!formData.address.trim()) errors.address = "Address is required";
    if (!formData.city.trim()) errors.city = "City is required";
    if (!formData.state.trim()) errors.state = "State is required";
    if (!formData.zip.trim()) errors.zip = "ZIP code is required";

    return errors;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // Clear previous errors
    setFormErrors({});

    // Validate form
    const errors = validateForm();
    if (Object.keys(errors).length > 0) {
      setFormErrors(errors);
      announceError("Please fix the errors in the form");
      return;
    }

    setIsLoading(true);

    try {
      await register(formData.email, formData.password, {
        first_name: formData.firstName,
        last_name: formData.lastName,
        phone: formData.phone,
        address: formData.address,
        city: formData.city,
        state: formData.state,
        zip: formData.zip,
      });

      showToast("Account created successfully! Please check your email to verify your account.", "success");
      announceSuccess("Account created successfully. Please check your email to verify your account.");

      // Redirect to login page with message
      router.push("/customer/login?registered=true");
    } catch (error: any) {
      const errorMessage = error.message || "Registration failed";
      showToast(errorMessage, "error");
      announceError(errorMessage);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 sm:p-6 bg-gray-50 dark:bg-gray-900">
      <div className="max-w-2xl w-full bg-white dark:bg-gray-800 rounded-2xl shadow-xl border border-gray-200 dark:border-gray-700 p-6 sm:p-8 space-y-6 my-8" role="main">
        <h1 className="sr-only">Customer Registration</h1>

        {/* Logo */}
        <div className="text-center space-y-4">
          <div className="flex justify-center mb-2">
            <div className="relative w-64 h-24 sm:w-80 sm:h-28">
              <Image
                src="/images/2seasons-logo.png"
                alt="2 Seasons Heating & Cooling"
                fill
                className="object-contain"
                priority
              />
            </div>
          </div>
          <div className="space-y-1">
            <div className="inline-flex items-center justify-center px-3 py-1 mb-2 text-xs font-medium text-blue-700 dark:text-blue-300 bg-blue-100 dark:bg-blue-900/30 rounded-full border border-blue-200 dark:border-blue-800">
              Customer Portal
            </div>
            <h2 className="text-2xl sm:text-3xl font-bold text-gray-900 dark:text-white">Create Account</h2>
            <p className="text-sm sm:text-base text-gray-600 dark:text-gray-400">Sign up to manage your HVAC services</p>
          </div>
        </div>

        {/* Registration Form */}
        <form onSubmit={handleSubmit} className="space-y-5" noValidate>
          {/* Personal Information */}
          <div className="space-y-4">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Personal Information</h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* First Name */}
              <div className="space-y-2">
                <label
                  htmlFor="firstName"
                  className="flex items-center justify-between text-sm font-medium text-gray-700 dark:text-gray-300"
                >
                  <span>First Name</span>
                  {formErrors.firstName && (
                    <span className="flex items-center gap-2 text-xs font-semibold text-rose-500">
                      <span className="h-1.5 w-1.5 rounded-full bg-rose-500" aria-hidden /> Required
                    </span>
                  )}
                </label>
                <input
                  ref={firstNameInputRef}
                  id="firstName"
                  type="text"
                  autoComplete="given-name"
                  required
                  aria-required="true"
                  aria-invalid={formErrors.firstName ? "true" : "false"}
                  aria-describedby={formErrors.firstName ? "firstName-error" : undefined}
                  value={formData.firstName}
                  onChange={(e) => {
                    setFormData({ ...formData, firstName: e.target.value });
                    if (formErrors.firstName) {
                    const { firstName, ...rest } = formErrors;
                    setFormErrors(rest);
                  }
                }}
                  className={inputClasses(Boolean(formErrors.firstName))}
                  placeholder="John"
                  disabled={isLoading}
                />
                {formErrors.firstName && (
                  <p id="firstName-error" role="alert" className="text-sm text-red-600 dark:text-red-400 mt-1">
                    {formErrors.firstName}
                  </p>
                )}
              </div>

              {/* Last Name */}
              <div className="space-y-2">
                <label
                  htmlFor="lastName"
                  className="flex items-center justify-between text-sm font-medium text-gray-700 dark:text-gray-300"
                >
                  <span>Last Name</span>
                  {formErrors.lastName && (
                    <span className="flex items-center gap-2 text-xs font-semibold text-rose-500">
                      <span className="h-1.5 w-1.5 rounded-full bg-rose-500" aria-hidden /> Required
                    </span>
                  )}
                </label>
                <input
                  id="lastName"
                  type="text"
                  autoComplete="family-name"
                  required
                  aria-required="true"
                  aria-invalid={formErrors.lastName ? "true" : "false"}
                  aria-describedby={formErrors.lastName ? "lastName-error" : undefined}
                  value={formData.lastName}
                  onChange={(e) => {
                    setFormData({ ...formData, lastName: e.target.value });
                    if (formErrors.lastName) {
                      const { lastName, ...rest } = formErrors;
                      setFormErrors(rest);
                    }
                  }}
                  className={inputClasses(Boolean(formErrors.lastName))}
                  placeholder="Doe"
                  disabled={isLoading}
                />
                {formErrors.lastName && (
                  <p id="lastName-error" role="alert" className="text-sm text-red-600 dark:text-red-400 mt-1">
                    {formErrors.lastName}
                  </p>
                )}
              </div>
            </div>

            {/* Email */}
            <div className="space-y-2">
              <label
                htmlFor="email"
                className="flex items-center justify-between text-sm font-medium text-gray-700 dark:text-gray-300"
              >
                <span>Email Address</span>
                {formErrors.email && (
                  <span className="flex items-center gap-2 text-xs font-semibold text-rose-500">
                    <span className="h-1.5 w-1.5 rounded-full bg-rose-500" aria-hidden /> Required
                  </span>
                )}
              </label>
              <input
                id="email"
                type="email"
                autoComplete="email"
                inputMode="email"
                required
                aria-required="true"
                aria-invalid={formErrors.email ? "true" : "false"}
                aria-describedby={formErrors.email ? "email-error" : undefined}
                value={formData.email}
                onChange={(e) => {
                  setFormData({ ...formData, email: e.target.value });
                  if (formErrors.email) {
                    const { email, ...rest } = formErrors;
                    setFormErrors(rest);
                  }
                }}
                className={inputClasses(Boolean(formErrors.email))}
                placeholder="john.doe@example.com"
                disabled={isLoading}
              />
              {formErrors.email && (
                <p id="email-error" role="alert" className="text-sm text-red-600 dark:text-red-400 mt-1">
                  {formErrors.email}
                </p>
              )}
            </div>

            {/* Phone */}
            <div className="space-y-2">
              <label
                htmlFor="phone"
                className="flex items-center justify-between text-sm font-medium text-gray-700 dark:text-gray-300"
              >
                <span>Phone Number</span>
                {formErrors.phone && (
                  <span className="flex items-center gap-2 text-xs font-semibold text-rose-500">
                    <span className="h-1.5 w-1.5 rounded-full bg-rose-500" aria-hidden /> Required
                  </span>
                )}
              </label>
              <input
                id="phone"
                type="tel"
                autoComplete="tel"
                inputMode="tel"
                required
                aria-required="true"
                aria-invalid={formErrors.phone ? "true" : "false"}
                aria-describedby={formErrors.phone ? "phone-error" : undefined}
                value={formData.phone}
                onChange={(e) => {
                  setFormData({ ...formData, phone: e.target.value });
                  if (formErrors.phone) {
                    const { phone, ...rest } = formErrors;
                    setFormErrors(rest);
                  }
                }}
                className={inputClasses(Boolean(formErrors.phone))}
                placeholder="(555) 123-4567"
                disabled={isLoading}
              />
              {formErrors.phone && (
                <p id="phone-error" role="alert" className="text-sm text-red-600 dark:text-red-400 mt-1">
                  {formErrors.phone}
                </p>
              )}
            </div>
          </div>

          {/* Service Address */}
          <div className="space-y-4 pt-4 border-t border-gray-200 dark:border-gray-700">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Service Address</h3>

            {/* Address */}
            <div className="space-y-2">
              <label
                htmlFor="address"
                className="flex items-center justify-between text-sm font-medium text-gray-700 dark:text-gray-300"
              >
                <span>Street Address</span>
                {formErrors.address && (
                  <span className="flex items-center gap-2 text-xs font-semibold text-rose-500">
                    <span className="h-1.5 w-1.5 rounded-full bg-rose-500" aria-hidden /> Required
                  </span>
                )}
              </label>
              <input
                id="address"
                type="text"
                autoComplete="street-address"
                required
                aria-required="true"
                aria-invalid={formErrors.address ? "true" : "false"}
                aria-describedby={formErrors.address ? "address-error" : undefined}
                value={formData.address}
                onChange={(e) => {
                  setFormData({ ...formData, address: e.target.value });
                  if (formErrors.address) {
                    const { address, ...rest } = formErrors;
                    setFormErrors(rest);
                  }
                }}
                className={inputClasses(Boolean(formErrors.address))}
                placeholder="123 Main St"
                disabled={isLoading}
              />
              {formErrors.address && (
                <p id="address-error" role="alert" className="text-sm text-red-600 dark:text-red-400 mt-1">
                  {formErrors.address}
                </p>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {/* City */}
              <div className="space-y-2">
                <label
                  htmlFor="city"
                  className="flex items-center justify-between text-sm font-medium text-gray-700 dark:text-gray-300"
                >
                  <span>City</span>
                  {formErrors.city && (
                    <span className="flex items-center gap-2 text-xs font-semibold text-rose-500">
                      <span className="h-1.5 w-1.5 rounded-full bg-rose-500" aria-hidden /> Required
                    </span>
                  )}
                </label>
                <input
                  id="city"
                  type="text"
                  autoComplete="address-level2"
                  required
                  aria-required="true"
                  aria-invalid={formErrors.city ? "true" : "false"}
                  aria-describedby={formErrors.city ? "city-error" : undefined}
                value={formData.city}
                onChange={(e) => {
                  setFormData({ ...formData, city: e.target.value });
                  if (formErrors.city) {
                    const { city, ...rest } = formErrors;
                    setFormErrors(rest);
                  }
                }}
                  className={inputClasses(Boolean(formErrors.city))}
                  placeholder="City"
                  disabled={isLoading}
                />
                {formErrors.city && (
                  <p id="city-error" role="alert" className="text-sm text-red-600 dark:text-red-400 mt-1">
                    {formErrors.city}
                  </p>
                )}
              </div>

              {/* State */}
              <div className="space-y-2">
                <label
                  htmlFor="state"
                  className="flex items-center justify-between text-sm font-medium text-gray-700 dark:text-gray-300"
                >
                  <span>State</span>
                  {formErrors.state && (
                    <span className="flex items-center gap-2 text-xs font-semibold text-rose-500">
                      <span className="h-1.5 w-1.5 rounded-full bg-rose-500" aria-hidden /> Required
                    </span>
                  )}
                </label>
                <input
                  id="state"
                  type="text"
                  autoComplete="address-level1"
                  required
                  aria-required="true"
                  aria-invalid={formErrors.state ? "true" : "false"}
                  aria-describedby={formErrors.state ? "state-error" : undefined}
                  value={formData.state}
                  onChange={(e) => {
                    setFormData({ ...formData, state: e.target.value });
                    if (formErrors.state) {
                      const { state, ...rest } = formErrors;
                      setFormErrors(rest);
                    }
                  }}
                  className={`${inputClasses(Boolean(formErrors.state))} uppercase`}
                  placeholder="ST"
                  disabled={isLoading}
                />
                {formErrors.state && (
                  <p id="state-error" role="alert" className="text-sm text-red-600 dark:text-red-400 mt-1">
                    {formErrors.state}
                  </p>
                )}
              </div>

              {/* ZIP */}
              <div className="space-y-2">
                <label
                  htmlFor="zip"
                  className="flex items-center justify-between text-sm font-medium text-gray-700 dark:text-gray-300"
                >
                  <span>ZIP Code</span>
                  {formErrors.zip && (
                    <span className="flex items-center gap-2 text-xs font-semibold text-rose-500">
                      <span className="h-1.5 w-1.5 rounded-full bg-rose-500" aria-hidden /> Required
                    </span>
                  )}
                </label>
                <input
                  id="zip"
                  type="text"
                  autoComplete="postal-code"
                  inputMode="numeric"
                  required
                  aria-required="true"
                  aria-invalid={formErrors.zip ? "true" : "false"}
                  aria-describedby={formErrors.zip ? "zip-error" : undefined}
                value={formData.zip}
                onChange={(e) => {
                  setFormData({ ...formData, zip: e.target.value });
                  if (formErrors.zip) {
                    const { zip, ...rest } = formErrors;
                    setFormErrors(rest);
                  }
                }}
                  className={inputClasses(Boolean(formErrors.zip))}
                  placeholder="12345"
                  disabled={isLoading}
                />
                {formErrors.zip && (
                  <p id="zip-error" role="alert" className="text-sm text-red-600 dark:text-red-400 mt-1">
                    {formErrors.zip}
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* Password */}
          <div className="space-y-4 pt-4 border-t border-gray-200 dark:border-gray-700">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Security</h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Password */}
              <div className="space-y-2">
                <label
                  htmlFor="password"
                  className="flex items-center justify-between text-sm font-medium text-gray-700 dark:text-gray-300"
                >
                  <span>Password</span>
                  {formErrors.password && (
                    <span className="flex items-center gap-2 text-xs font-semibold text-rose-500">
                      <span className="h-1.5 w-1.5 rounded-full bg-rose-500" aria-hidden /> Required
                    </span>
                  )}
                </label>
                <input
                  id="password"
                  type="password"
                  autoComplete="new-password"
                  required
                  aria-required="true"
                  aria-invalid={formErrors.password ? "true" : "false"}
                  aria-describedby={formErrors.password ? "password-error" : undefined}
                  value={formData.password}
                  onChange={(e) => {
                    setFormData({ ...formData, password: e.target.value });
                    if (formErrors.password) {
                      const { password, ...rest } = formErrors;
                      setFormErrors(rest);
                    }
                  }}
                  className={inputClasses(Boolean(formErrors.password))}
                  placeholder="Create a password"
                  disabled={isLoading}
                />
                {formErrors.password && (
                  <p id="password-error" role="alert" className="text-sm text-red-600 dark:text-red-400 mt-1">
                    {formErrors.password}
                  </p>
                )}
                <p className="text-xs text-gray-500 dark:text-gray-400">Must be at least 8 characters</p>
              </div>

              {/* Confirm Password */}
              <div className="space-y-2">
                <label
                  htmlFor="confirmPassword"
                  className="flex items-center justify-between text-sm font-medium text-gray-700 dark:text-gray-300"
                >
                  <span>Confirm Password</span>
                  {formErrors.confirmPassword && (
                    <span className="flex items-center gap-2 text-xs font-semibold text-rose-500">
                      <span className="h-1.5 w-1.5 rounded-full bg-rose-500" aria-hidden /> Required
                    </span>
                  )}
                </label>
                <input
                  id="confirmPassword"
                  type="password"
                  autoComplete="new-password"
                  required
                  aria-required="true"
                  aria-invalid={formErrors.confirmPassword ? "true" : "false"}
                  aria-describedby={formErrors.confirmPassword ? "confirmPassword-error" : undefined}
                  value={formData.confirmPassword}
                  onChange={(e) => {
                    setFormData({ ...formData, confirmPassword: e.target.value });
                    if (formErrors.confirmPassword) {
                      const { confirmPassword, ...rest } = formErrors;
                      setFormErrors(rest);
                    }
                  }}
                  className={inputClasses(Boolean(formErrors.confirmPassword))}
                  placeholder="Confirm password"
                  disabled={isLoading}
                />
                {formErrors.confirmPassword && (
                  <p id="confirmPassword-error" role="alert" className="text-sm text-red-600 dark:text-red-400 mt-1">
                    {formErrors.confirmPassword}
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* Submit Button */}
          <button
            type="submit"
            disabled={isLoading}
            className="mt-6 inline-flex w-full items-center justify-center rounded-2xl bg-gradient-to-r from-blue-600 via-blue-500 to-sky-500 px-4 py-3 text-sm font-semibold text-white shadow-[0_12px_30px_rgba(37,99,235,0.35)] transition hover:from-blue-600 hover:via-blue-500 hover:to-sky-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400/80 focus-visible:ring-offset-2 focus-visible:ring-offset-white disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isLoading ? (
              <div className="flex items-center justify-center gap-2">
                <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                Creating Account...
              </div>
            ) : (
              "Create Account"
            )}
          </button>
        </form>

        {/* Login Link */}
        <div className="text-center space-y-1 pt-4 border-t border-gray-200 dark:border-gray-700">
          <p className="text-sm text-gray-600 dark:text-gray-400">
            Already have an account?{" "}
            <Link
              href="/customer/login"
              className="text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300 font-medium transition-colors"
            >
              Sign in
            </Link>
          </p>
        </div>

        {/* Back to Main Site */}
        <div className="text-center">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-sm text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200 transition-colors"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
            </svg>
            Back to main site
          </Link>
        </div>
      </div>
    </div>
  );
}
