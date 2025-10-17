/**
 * 2SEASONS HVAC - PAYMENT SYSTEM TYPES
 *
 * Comprehensive TypeScript type definitions for the payment system
 * including Stripe integration, recurring billing, payment plans,
 * refunds, and dunning management.
 */

import Stripe from 'stripe';

// =====================================================
// PAYMENT METHOD TYPES
// =====================================================

export type PaymentMethodType = 'card' | 'ach_debit' | 'us_bank_account' | 'sepa_debit';
export type PaymentMethodStatus = 'active' | 'expired' | 'failed' | 'pending_verification' | 'disabled';
export type CardBrand = 'visa' | 'mastercard' | 'amex' | 'discover' | 'diners' | 'jcb' | 'unionpay' | 'unknown';
export type CardFunding = 'credit' | 'debit' | 'prepaid' | 'unknown';
export type BankAccountType = 'checking' | 'savings';

export interface PaymentMethod {
  id: string;
  customer_id: string;
  stripe_payment_method_id: string | null;
  stripe_customer_id: string;
  type: PaymentMethodType;
  status: PaymentMethodStatus;

  // Card details
  card_brand?: CardBrand;
  card_last4?: string;
  card_exp_month?: number;
  card_exp_year?: number;
  card_funding?: CardFunding;

  // Bank account details
  bank_name?: string;
  bank_last4?: string;
  bank_account_type?: BankAccountType;
  bank_routing_number_last4?: string;

  // Security
  fingerprint?: string;
  is_verified: boolean;
  verified_at?: string;
  verification_method?: string;
  three_d_secure_usage?: string;

  // Billing details
  billing_name: string;
  billing_email: string;
  billing_phone?: string;
  billing_address_line1?: string;
  billing_address_line2?: string;
  billing_city?: string;
  billing_state?: string;
  billing_postal_code?: string;
  billing_country: string;

  // Preferences
  is_default: boolean;
  allow_recurring: boolean;

  // Metadata
  metadata: Record<string, any>;
  notes?: string;

  // Audit
  created_at: string;
  updated_at: string;
  created_by?: string;
  updated_by?: string;
}

export interface CreatePaymentMethodInput {
  customer_id: string;
  stripe_payment_method_id: string;
  stripe_customer_id: string;
  type: PaymentMethodType;
  billing_name: string;
  billing_email: string;
  billing_phone?: string;
  billing_address?: {
    line1?: string;
    line2?: string;
    city?: string;
    state?: string;
    postal_code?: string;
    country?: string;
  };
  is_default?: boolean;
  allow_recurring?: boolean;
  metadata?: Record<string, any>;
}

// =====================================================
// RECURRING BILLING TYPES
// =====================================================

export type BillingFrequency = 'weekly' | 'biweekly' | 'monthly' | 'quarterly' | 'semi_annual' | 'annual';
export type RecurringBillingStatus = 'active' | 'paused' | 'cancelled' | 'completed' | 'past_due' | 'suspended';

export interface RecurringBillingSchedule {
  id: string;
  customer_id: string;
  payment_method_id?: string;
  stripe_subscription_id?: string;
  stripe_price_id?: string;

  // Schedule details
  name: string;
  description?: string;
  frequency: BillingFrequency;
  amount: number;
  currency: string;

  // Timing
  start_date: string;
  end_date?: string;
  next_billing_date?: string;
  last_billing_date?: string;
  billing_day_of_month?: number;
  billing_day_of_week?: number;

  // Status
  status: RecurringBillingStatus;
  cancel_at_period_end: boolean;
  cancelled_at?: string;
  cancellation_reason?: string;

  // Retry logic
  retry_attempts: number;
  max_retry_attempts: number;
  last_retry_at?: string;

  // Statistics
  total_billing_cycles: number;
  successful_payments: number;
  failed_payments: number;
  total_amount_collected: number;

  // Settings
  prorate_on_change: boolean;
  send_reminder_days_before: number;
  send_receipt_email: boolean;
  reminder_sent_at?: string;

  // Trial
  trial_start_date?: string;
  trial_end_date?: string;
  is_trial_active: boolean;

  // Metadata
  metadata: Record<string, any>;
  notes?: string;

  // Audit
  created_at: string;
  updated_at: string;
  created_by?: string;
  updated_by?: string;
}

export interface CreateRecurringBillingInput {
  customer_id: string;
  payment_method_id?: string;
  name: string;
  description?: string;
  frequency: BillingFrequency;
  amount: number;
  currency?: string;
  start_date: string;
  billing_day_of_month?: number;
  trial_days?: number;
  metadata?: Record<string, any>;
}

// =====================================================
// PAYMENT PLAN TYPES
// =====================================================

export type PaymentPlanStatus = 'pending' | 'active' | 'completed' | 'defaulted' | 'cancelled';
export type PaymentPlanFrequency = 'weekly' | 'biweekly' | 'monthly';

export interface PaymentPlan {
  id: string;
  customer_id: string;
  invoice_id?: string;
  payment_method_id?: string;

  // Plan details
  name: string;
  description?: string;
  total_amount: number;
  down_payment: number;
  installment_amount: number;
  number_of_installments: number;
  frequency: PaymentPlanFrequency;

  // Financial calculations
  interest_rate: number;
  total_interest: number;
  total_with_interest: number;

  // Tracking
  amount_paid: number;
  remaining_balance: number;
  installments_paid: number;
  installments_remaining: number;

  // Schedule
  start_date: string;
  first_payment_date: string;
  next_payment_date?: string;
  final_payment_date: string;

  // Status
  status: PaymentPlanStatus;

  // Late payments
  allow_late_fees: boolean;
  late_fee_amount: number;
  late_fee_grace_period_days: number;
  total_late_fees: number;

  // Early payoff
  allow_early_payoff: boolean;
  early_payoff_discount_percent: number;
  early_payoff_amount?: number;

  // Auto-payment
  auto_payment_enabled: boolean;

  // Agreement
  agreement_signed: boolean;
  agreement_signed_at?: string;
  agreement_signed_by?: string;
  agreement_ip_address?: string;

  // Metadata
  metadata: Record<string, any>;
  notes?: string;

  // Audit
  created_at: string;
  updated_at: string;
  created_by?: string;
  updated_by?: string;
}

export interface CreatePaymentPlanInput {
  customer_id: string;
  invoice_id?: string;
  payment_method_id?: string;
  name: string;
  description?: string;
  total_amount: number;
  down_payment?: number;
  number_of_installments: number;
  frequency: PaymentPlanFrequency;
  interest_rate?: number;
  start_date: string;
  allow_late_fees?: boolean;
  late_fee_amount?: number;
  metadata?: Record<string, any>;
}

export interface PaymentInstallment {
  id: string;
  payment_plan_id: string;
  payment_transaction_id?: string;
  installment_number: number;
  amount: number;
  interest_portion: number;
  principal_portion: number;
  due_date: string;
  grace_period_end_date?: string;
  status: 'pending' | 'processing' | 'paid' | 'late' | 'failed' | 'waived';
  paid_amount: number;
  paid_at?: string;
  is_late: boolean;
  late_fee_amount: number;
  late_fee_applied_at?: string;
  metadata: Record<string, any>;
  notes?: string;
  created_at: string;
  updated_at: string;
}

// =====================================================
// PAYMENT TRANSACTION TYPES
// =====================================================

export type PaymentTransactionType = 'one_time' | 'recurring' | 'installment' | 'refund' | 'partial_payment';
export type PaymentTransactionStatus = 'pending' | 'processing' | 'succeeded' | 'failed' | 'cancelled' | 'requires_action' | 'requires_capture';
export type RiskLevel = 'normal' | 'elevated' | 'highest';

export interface PaymentTransaction {
  id: string;
  customer_id: string;
  invoice_id?: string;
  payment_method_id?: string;
  recurring_billing_schedule_id?: string;
  payment_plan_id?: string;

  // Stripe
  stripe_payment_intent_id?: string;
  stripe_charge_id?: string;
  stripe_refund_id?: string;

  // Transaction details
  type: PaymentTransactionType;
  amount: number;
  currency: string;

  // Status
  status: PaymentTransactionStatus;
  failure_code?: string;
  failure_message?: string;

  // Payment method used
  payment_method_type?: string;
  payment_method_last4?: string;
  payment_method_brand?: string;

  // Risk & fraud
  risk_score?: number;
  risk_level?: RiskLevel;
  fraud_detected: boolean;

  // 3D Secure
  three_d_secure_authenticated?: boolean;
  three_d_secure_version?: string;

  // Fees
  processing_fee: number;
  net_amount?: number;

  // Timing
  initiated_at: string;
  processed_at?: string;
  settled_at?: string;

  // Idempotency
  idempotency_key: string;

  // Receipt
  receipt_url?: string;
  receipt_number?: string;
  receipt_sent: boolean;
  receipt_sent_at?: string;

  // Metadata
  metadata: Record<string, any>;
  error_details?: Record<string, any>;
  notes?: string;

  // Audit
  created_at: string;
  updated_at: string;
  created_by?: string;
  updated_by?: string;
}

export interface CreatePaymentIntentInput {
  customer_id: string;
  amount: number;
  currency?: string;
  payment_method_id?: string;
  invoice_id?: string;
  type?: PaymentTransactionType;
  metadata?: Record<string, any>;
  return_url?: string;
  setup_future_usage?: 'on_session' | 'off_session';
}

export interface ConfirmPaymentInput {
  payment_intent_id: string;
  payment_method?: string;
  return_url?: string;
}

// =====================================================
// REFUND TYPES
// =====================================================

export type RefundType = 'full' | 'partial';
export type RefundReason = 'duplicate' | 'fraudulent' | 'requested_by_customer' | 'service_not_provided' | 'other';
export type RefundStatus = 'pending' | 'processing' | 'succeeded' | 'failed' | 'cancelled';
export type RefundDestination = 'original_payment_method' | 'account_credit';
export type RefundApprovalStatus = 'pending' | 'approved' | 'rejected';

export interface Refund {
  id: string;
  payment_transaction_id: string;
  customer_id: string;
  stripe_refund_id?: string;

  // Refund details
  refund_type: RefundType;
  amount: number;
  currency: string;
  reason: RefundReason;
  reason_details?: string;

  // Status
  status: RefundStatus;
  failure_reason?: string;

  // Destination
  destination: RefundDestination;

  // Approval
  requires_approval: boolean;
  approval_status: RefundApprovalStatus;
  approved_by?: string;
  approved_at?: string;
  rejected_by?: string;
  rejected_at?: string;
  rejection_reason?: string;

  // Processing
  processed_at?: string;
  completed_at?: string;

  // Receipt
  receipt_url?: string;
  receipt_sent: boolean;
  receipt_sent_at?: string;

  // Accounting
  accounting_entry_id?: string;
  accounting_synced: boolean;
  accounting_synced_at?: string;

  // Metadata
  metadata: Record<string, any>;
  notes?: string;

  // Audit
  created_at: string;
  updated_at: string;
  created_by?: string;
  updated_by?: string;
}

export interface CreateRefundInput {
  payment_transaction_id: string;
  customer_id: string;
  amount?: number; // Optional for partial refund
  reason: RefundReason;
  reason_details?: string;
  destination?: RefundDestination;
  requires_approval?: boolean;
  metadata?: Record<string, any>;
}

// =====================================================
// DUNNING TYPES
// =====================================================

export type DunningStatus = 'pending' | 'in_progress' | 'retry_successful' | 'retry_failed' | 'abandoned' | 'recovered';
export type RetryStrategy = 'immediate' | 'linear' | 'exponential_backoff';
export type DunningResult = 'success' | 'failed' | 'payment_method_error' | 'insufficient_funds' | 'card_declined' | 'cancelled';
export type NotificationType = 'email' | 'sms' | 'both';
export type RecoveryMethod = 'auto_retry' | 'customer_initiated' | 'manual_payment' | 'payment_plan';

export interface DunningHistory {
  id: string;
  customer_id: string;
  payment_transaction_id?: string;
  recurring_billing_schedule_id?: string;
  payment_plan_id?: string;

  // Dunning details
  attempt_number: number;
  max_attempts: number;
  status: DunningStatus;

  // Retry schedule
  scheduled_retry_at: string;
  attempted_at?: string;
  next_retry_at?: string;

  // Strategy
  retry_strategy: RetryStrategy;
  retry_interval_hours: number;

  // Payment method
  payment_method_id?: string;
  original_payment_method_id?: string;
  payment_method_changed: boolean;

  // Amounts
  original_amount: number;
  attempted_amount?: number;
  late_fees_applied: number;
  total_amount?: number;

  // Results
  result?: DunningResult;
  failure_code?: string;
  failure_message?: string;

  // Communication
  notification_sent: boolean;
  notification_type?: NotificationType;
  notification_sent_at?: string;
  customer_responded: boolean;
  customer_response_at?: string;

  // Account actions
  account_suspended: boolean;
  account_suspended_at?: string;
  suspension_reason?: string;

  // Recovery metrics
  time_to_recovery_hours?: number;
  recovery_method?: RecoveryMethod;

  // Metadata
  metadata: Record<string, any>;
  notes?: string;

  // Audit
  created_at: string;
  updated_at: string;
  created_by?: string;
  updated_by?: string;
}

export interface DunningConfig {
  max_attempts: number;
  retry_strategy: RetryStrategy;
  retry_intervals_hours: number[];
  send_notifications: boolean;
  suspend_account_after_attempts: number;
  notification_templates: {
    first_failure: string;
    second_failure: string;
    final_failure: string;
  };
}

// =====================================================
// STRIPE WEBHOOK TYPES
// =====================================================

export interface StripeWebhookEvent {
  id: string;
  type: string;
  data: {
    object: any;
  };
  created: number;
  livemode: boolean;
}

export type StripeWebhookEventType =
  | 'payment_intent.succeeded'
  | 'payment_intent.payment_failed'
  | 'payment_intent.requires_action'
  | 'payment_intent.canceled'
  | 'payment_method.attached'
  | 'payment_method.detached'
  | 'charge.succeeded'
  | 'charge.failed'
  | 'charge.refunded'
  | 'customer.subscription.created'
  | 'customer.subscription.updated'
  | 'customer.subscription.deleted'
  | 'invoice.payment_succeeded'
  | 'invoice.payment_failed'
  | 'charge.dispute.created';

// =====================================================
// API RESPONSE TYPES
// =====================================================

export interface PaymentIntentResponse {
  success: boolean;
  payment_intent?: Stripe.PaymentIntent;
  client_secret?: string;
  transaction_id?: string;
  error?: string;
}

export interface PaymentMethodResponse {
  success: boolean;
  payment_method?: PaymentMethod;
  stripe_payment_method?: Stripe.PaymentMethod;
  error?: string;
}

export interface SubscriptionResponse {
  success: boolean;
  subscription?: Stripe.Subscription;
  schedule?: RecurringBillingSchedule;
  error?: string;
}

export interface RefundResponse {
  success: boolean;
  refund?: Refund;
  stripe_refund?: Stripe.Refund;
  error?: string;
}

export interface PaymentPlanResponse {
  success: boolean;
  payment_plan?: PaymentPlan;
  installments?: PaymentInstallment[];
  error?: string;
}

// =====================================================
// ERROR TYPES
// =====================================================

export class PaymentError extends Error {
  code: string;
  type: 'card_error' | 'invalid_request' | 'api_error' | 'authentication_error' | 'rate_limit_error';
  decline_code?: string;
  payment_intent_id?: string;

  constructor(
    message: string,
    code: string,
    type: 'card_error' | 'invalid_request' | 'api_error' | 'authentication_error' | 'rate_limit_error',
    decline_code?: string,
    payment_intent_id?: string
  ) {
    super(message);
    this.name = 'PaymentError';
    this.code = code;
    this.type = type;
    this.decline_code = decline_code;
    this.payment_intent_id = payment_intent_id;
  }
}

// =====================================================
// UTILITY TYPES
// =====================================================

export interface PaymentSummary {
  total_paid: number;
  total_pending: number;
  total_failed: number;
  total_refunded: number;
  active_subscriptions: number;
  active_payment_plans: number;
  payment_success_rate: number;
}

export interface PaymentScheduleItem {
  installment_number: number;
  due_date: string;
  amount: number;
  principal: number;
  interest: number;
  balance: number;
}
