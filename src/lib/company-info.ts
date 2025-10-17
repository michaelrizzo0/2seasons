/**
 * Company Information Constants
 * Used for invoices, emails, and other business documents
 */

export const COMPANY_INFO = {
  name: '2 Seasons Heating & Cooling',
  legalName: '2 Seasons Heating & Cooling LLC',
  tagline: 'Comfort All Year Round',

  // Contact Information
  phone: '(262) 275-5800',
  phoneFormatted: '262-275-5800',
  email: '2seasonsheating@gmail.com',
  website: 'www.2seasonsheating.com',

  // Business Address
  address: {
    street: '104 N. Main Street',
    city: 'Walworth',
    state: 'WI',
    zip: '53184-9780',
    full: '104 N. Main Street, Walworth, WI 53184-9780',
  },

  // Business Hours
  hours: {
    regular: '8:00 AM - 4:00 PM',
    days: 'Monday - Saturday',
    emergency: '24/7 Emergency Service',
    emergencyNote: 'No additional charge for emergency calls',
  },

  // Branding
  logo: '/images/2seasons-logo.png',
  primaryColor: '#3B82F6', // Blue
  secondaryColor: '#F97316', // Orange

  // Business Terms
  defaultPaymentTerms: 'Net 30',
  defaultTaxRate: 0.055, // 5.5% Wisconsin sales tax

  // Invoice Footer
  paymentInstructions: 'Payment can be made by cash, check, credit card, or bank transfer. Call (262) 275-5800 to pay by phone.',
  paymentMethods: ['Cash', 'Check', 'Credit Card', 'ACH/Bank Transfer', 'Financing Available'],

  latePaymentPolicy: 'A late fee of 1.5% per month will be charged on balances over 30 days past due.',

  thankYouMessage: 'Thank you for your business! We appreciate the opportunity to serve you.',

  // License & Insurance
  licenseNumber: 'WI-HVAC-2024-001',
  insuranceNumber: 'GL-2024-556789',

  // Social Media (optional - add if needed)
  social: {
    facebook: '',
    twitter: '',
    linkedin: '',
  },
} as const;

export type CompanyInfo = typeof COMPANY_INFO;
