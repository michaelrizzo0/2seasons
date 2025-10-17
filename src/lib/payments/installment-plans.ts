/**
 * 2SEASONS HVAC - INSTALLMENT PLANS LIBRARY
 *
 * Comprehensive payment plan management with:
 * - Split large invoices into installments
 * - Calculate payment schedules with interest
 * - Track installment status and payments
 * - Auto-charge on due dates
 * - Early payoff calculations
 * - Late payment penalties and grace periods
 */

import { createClient } from '@/lib/supabase-client';
import {
  PaymentPlan,
  CreatePaymentPlanInput,
  PaymentInstallment,
  PaymentPlanResponse,
  PaymentScheduleItem,
  PaymentError,
} from './types';
import { stripe } from './stripe-integration';
import { logger } from '@/lib/logger';

/**
 * Create a payment plan
 * Splits invoice into installments with optional interest
 */
export async function createPaymentPlan(
  input: CreatePaymentPlanInput
): Promise<PaymentPlanResponse> {
  const supabase = createClient();

  try {
    // Validate input
    if (!input.customer_id || !input.total_amount || input.total_amount <= 0) {
      throw new PaymentError('Invalid payment plan input', 'invalid_input', 'invalid_request');
    }

    if (input.number_of_installments < 1) {
      throw new PaymentError(
        'Number of installments must be at least 1',
        'invalid_installments',
        'invalid_request'
      );
    }

    // Get customer details
    const { data: customer, error: customerError } = await supabase
      .from('customers')
      .select('*')
      .eq('id', input.customer_id)
      .single();

    if (customerError || !customer) {
      throw new PaymentError('Customer not found', 'customer_not_found', 'invalid_request');
    }

    // Calculate payment plan financials
    const downPayment = input.down_payment || 0;
    const principalAmount = input.total_amount - downPayment;
    const interestRate = input.interest_rate || 0;

    // Calculate total interest using simple interest formula
    const totalInterest = calculateTotalInterest(
      principalAmount,
      interestRate,
      input.number_of_installments,
      input.frequency
    );

    const totalWithInterest = principalAmount + totalInterest;

    // Calculate installment amount (equal payments)
    const installmentAmount = Number(
      (totalWithInterest / input.number_of_installments).toFixed(2)
    );

    // Adjust last installment to account for rounding
    const totalOfInstallments = installmentAmount * input.number_of_installments;
    const lastInstallmentAdjustment = totalWithInterest - totalOfInstallments;

    // Calculate dates
    const startDate = new Date(input.start_date);
    const firstPaymentDate = new Date(startDate);

    // If there's a down payment, first installment is due after one period
    if (downPayment > 0) {
      firstPaymentDate.setDate(
        firstPaymentDate.getDate() + getFrequencyDays(input.frequency)
      );
    }

    const finalPaymentDate = calculateFinalPaymentDate(
      firstPaymentDate,
      input.frequency,
      input.number_of_installments
    );

    // Calculate early payoff amount (with discount if applicable)
    const earlyPayoffDiscount = input.allow_early_payoff !== false ? 0 : 0;
    const earlyPayoffAmount = totalWithInterest * (1 - earlyPayoffDiscount / 100);

    // Create payment plan in database
    const { data: paymentPlan, error: planError } = await supabase
      .from('payment_plans')
      .insert({
        customer_id: input.customer_id,
        invoice_id: input.invoice_id,
        payment_method_id: input.payment_method_id,
        name: input.name,
        description: input.description,
        total_amount: input.total_amount,
        down_payment: downPayment,
        installment_amount: installmentAmount,
        number_of_installments: input.number_of_installments,
        frequency: input.frequency,
        interest_rate: interestRate,
        total_interest: totalInterest,
        total_with_interest: totalWithInterest,
        amount_paid: downPayment, // Down payment counts as paid
        remaining_balance: totalWithInterest,
        installments_paid: 0,
        installments_remaining: input.number_of_installments,
        start_date: input.start_date,
        first_payment_date: firstPaymentDate.toISOString().split('T')[0],
        next_payment_date: firstPaymentDate.toISOString().split('T')[0],
        final_payment_date: finalPaymentDate.toISOString().split('T')[0],
        status: 'pending',
        allow_late_fees: input.allow_late_fees !== false,
        late_fee_amount: input.late_fee_amount || 25.0,
        late_fee_grace_period_days: 5,
        allow_early_payoff: input.allow_early_payoff !== false,
        early_payoff_discount_percent: earlyPayoffDiscount,
        early_payoff_amount: earlyPayoffAmount,
        auto_payment_enabled: true,
        metadata: input.metadata || {},
      })
      .select()
      .single();

    if (planError) {
      throw new PaymentError('Failed to create payment plan', 'creation_error', 'api_error');
    }

    // Generate installment schedule
    const installments = await generateInstallmentSchedule(
      paymentPlan.id,
      firstPaymentDate,
      input.frequency,
      input.number_of_installments,
      installmentAmount,
      lastInstallmentAdjustment,
      principalAmount,
      totalInterest
    );

    return {
      success: true,
      payment_plan: paymentPlan,
      installments,
    };
  } catch (error) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Payment plan creation failed');

    if (error instanceof PaymentError) {
      return {
        success: false,
        error: error.message,
      };
    }

    return {
      success: false,
      error: 'Failed to create payment plan',
    };
  }
}

/**
 * Generate installment schedule
 * Creates individual installment records with due dates
 */
async function generateInstallmentSchedule(
  paymentPlanId: string,
  firstPaymentDate: Date,
  frequency: string,
  numberOfInstallments: number,
  installmentAmount: number,
  lastInstallmentAdjustment: number,
  principalAmount: number,
  totalInterest: number
): Promise<PaymentInstallment[]> {
  const supabase = createClient();
  const installments: any[] = [];

  // Calculate interest per installment (simple division for now)
  const interestPerInstallment = totalInterest / numberOfInstallments;
  const principalPerInstallment = principalAmount / numberOfInstallments;

  let currentDate = new Date(firstPaymentDate);

  for (let i = 1; i <= numberOfInstallments; i++) {
    const isLastInstallment = i === numberOfInstallments;
    const amount = isLastInstallment
      ? installmentAmount + lastInstallmentAdjustment
      : installmentAmount;

    const gracePeriodDate = new Date(currentDate);
    gracePeriodDate.setDate(gracePeriodDate.getDate() + 5);

    installments.push({
      payment_plan_id: paymentPlanId,
      installment_number: i,
      amount,
      interest_portion: Number(interestPerInstallment.toFixed(2)),
      principal_portion: isLastInstallment
        ? Number((amount - interestPerInstallment - lastInstallmentAdjustment).toFixed(2))
        : Number(principalPerInstallment.toFixed(2)),
      due_date: currentDate.toISOString().split('T')[0],
      grace_period_end_date: gracePeriodDate.toISOString().split('T')[0],
      status: 'pending',
    });

    // Calculate next due date
    currentDate = calculateNextDueDate(currentDate, frequency);
  }

  // Insert all installments
  const { data: createdInstallments, error } = await supabase
    .from('payment_installments')
    .insert(installments)
    .select();

  if (error) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Failed to create installments');
    return [];
  }

  return createdInstallments || [];
}

/**
 * Process installment payment
 * Charges customer for a specific installment
 */
export async function processInstallmentPayment(
  installmentId: string
): Promise<{ success: boolean; transaction_id?: string; error?: string }> {
  const supabase = createClient();

  try {
    // Get installment details
    const { data: installment, error: installmentError } = await supabase
      .from('payment_installments')
      .select('*, payment_plans(*)')
      .eq('id', installmentId)
      .single();

    if (installmentError || !installment) {
      throw new Error('Installment not found');
    }

    const plan = installment.payment_plans;

    // Check if already paid
    if (installment.status === 'paid') {
      return { success: true, error: 'Already paid' };
    }

    // Get payment method
    if (!plan.payment_method_id) {
      throw new Error('No payment method configured');
    }

    const { data: paymentMethod } = await supabase
      .from('payment_methods')
      .select('stripe_payment_method_id, stripe_customer_id')
      .eq('id', plan.payment_method_id)
      .single();

    if (!paymentMethod?.stripe_payment_method_id) {
      throw new Error('Invalid payment method');
    }

    // Check for late fees
    const today = new Date();
    const dueDate = new Date(installment.due_date);
    const gracePeriodEnd = new Date(installment.grace_period_end_date);
    let lateFeeAmount = 0;

    if (today > gracePeriodEnd && plan.allow_late_fees) {
      lateFeeAmount = plan.late_fee_amount;
    }

    const totalAmount = installment.amount + lateFeeAmount;

    // Create payment intent
    const idempotencyKey = `installment_${installmentId}_${Date.now()}`;

    const paymentIntent = await stripe.paymentIntents.create(
      {
        amount: Math.round(totalAmount * 100),
        currency: 'usd',
        customer: paymentMethod.stripe_customer_id,
        payment_method: paymentMethod.stripe_payment_method_id,
        confirm: true,
        off_session: true,
        metadata: {
          installment_id: installmentId,
          payment_plan_id: plan.id,
          customer_id: plan.customer_id,
          installment_number: installment.installment_number,
        },
      },
      { idempotencyKey }
    );

    // Record transaction
    const { data: transaction } = await supabase
      .from('payment_transactions')
      .insert({
        customer_id: plan.customer_id,
        payment_method_id: plan.payment_method_id,
        payment_plan_id: plan.id,
        invoice_id: plan.invoice_id,
        stripe_payment_intent_id: paymentIntent.id,
        type: 'installment',
        amount: totalAmount,
        currency: 'usd',
        status: paymentIntent.status === 'succeeded' ? 'succeeded' : 'processing',
        idempotency_key: idempotencyKey,
        initiated_at: new Date().toISOString(),
        processed_at: paymentIntent.status === 'succeeded' ? new Date().toISOString() : undefined,
      })
      .select()
      .single();

    if (paymentIntent.status === 'succeeded') {
      // Update installment
      await supabase
        .from('payment_installments')
        .update({
          status: 'paid',
          paid_amount: totalAmount,
          paid_at: new Date().toISOString(),
          payment_transaction_id: transaction?.id,
          is_late: today > dueDate,
          late_fee_amount: lateFeeAmount,
          late_fee_applied_at: lateFeeAmount > 0 ? new Date().toISOString() : undefined,
        })
        .eq('id', installmentId);

      // Update payment plan progress (triggers will handle this)
      // Check if all installments are paid
      const { data: allInstallments } = await supabase
        .from('payment_installments')
        .select('status')
        .eq('payment_plan_id', plan.id);

      const allPaid = allInstallments?.every((inst) => inst.status === 'paid');

      if (allPaid) {
        await supabase
          .from('payment_plans')
          .update({
            status: 'completed',
            updated_at: new Date().toISOString(),
          })
          .eq('id', plan.id);
      } else {
        // Update next payment date
        const { data: nextInstallment } = await supabase
          .from('payment_installments')
          .select('due_date')
          .eq('payment_plan_id', plan.id)
          .eq('status', 'pending')
          .order('installment_number', { ascending: true })
          .limit(1)
          .single();

        if (nextInstallment) {
          await supabase
            .from('payment_plans')
            .update({
              next_payment_date: nextInstallment.due_date,
              updated_at: new Date().toISOString(),
            })
            .eq('id', plan.id);
        }
      }
    }

    return {
      success: paymentIntent.status === 'succeeded',
      transaction_id: transaction?.id,
    };
  } catch (error) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Installment payment failed');
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Payment failed',
    };
  }
}

/**
 * Calculate early payoff amount
 * Returns discounted payoff amount if applicable
 */
export async function calculateEarlyPayoff(
  paymentPlanId: string
): Promise<{ success: boolean; payoff_amount?: number; savings?: number; error?: string }> {
  const supabase = createClient();

  try {
    const { data: plan, error } = await supabase
      .from('payment_plans')
      .select('*')
      .eq('id', paymentPlanId)
      .single();

    if (error || !plan) {
      throw new Error('Payment plan not found');
    }

    if (!plan.allow_early_payoff) {
      return {
        success: false,
        error: 'Early payoff not allowed',
      };
    }

    // Calculate remaining balance without future interest
    const { data: unpaidInstallments } = await supabase
      .from('payment_installments')
      .select('principal_portion, interest_portion')
      .eq('payment_plan_id', paymentPlanId)
      .eq('status', 'pending');

    if (!unpaidInstallments || unpaidInstallments.length === 0) {
      return {
        success: false,
        error: 'No unpaid installments',
      };
    }

    const remainingPrincipal = unpaidInstallments.reduce(
      (sum, inst) => sum + Number(inst.principal_portion),
      0
    );

    const remainingInterest = unpaidInstallments.reduce(
      (sum, inst) => sum + Number(inst.interest_portion),
      0
    );

    // Apply discount if configured
    const discount = plan.early_payoff_discount_percent || 0;
    const payoffAmount = remainingPrincipal * (1 - discount / 100);

    // Savings = future interest + discount on principal
    const savings = remainingInterest + (remainingPrincipal - payoffAmount);

    return {
      success: true,
      payoff_amount: Number(payoffAmount.toFixed(2)),
      savings: Number(savings.toFixed(2)),
    };
  } catch (error) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Early payoff calculation failed');
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Calculation failed',
    };
  }
}

/**
 * Process early payoff
 * Pays off remaining balance with optional discount
 */
export async function processEarlyPayoff(
  paymentPlanId: string
): Promise<{ success: boolean; transaction_id?: string; error?: string }> {
  const supabase = createClient();

  try {
    // Calculate payoff amount
    const payoffCalc = await calculateEarlyPayoff(paymentPlanId);

    if (!payoffCalc.success || !payoffCalc.payoff_amount) {
      throw new Error(payoffCalc.error || 'Failed to calculate payoff');
    }

    // Get plan details
    const { data: plan } = await supabase
      .from('payment_plans')
      .select('*')
      .eq('id', paymentPlanId)
      .single();

    if (!plan || !plan.payment_method_id) {
      throw new Error('Invalid payment plan');
    }

    // Get payment method
    const { data: paymentMethod } = await supabase
      .from('payment_methods')
      .select('stripe_payment_method_id, stripe_customer_id')
      .eq('id', plan.payment_method_id)
      .single();

    if (!paymentMethod?.stripe_payment_method_id) {
      throw new Error('Invalid payment method');
    }

    // Create payment intent for payoff amount
    const idempotencyKey = `payoff_${paymentPlanId}_${Date.now()}`;

    const paymentIntent = await stripe.paymentIntents.create(
      {
        amount: Math.round(payoffCalc.payoff_amount * 100),
        currency: 'usd',
        customer: paymentMethod.stripe_customer_id,
        payment_method: paymentMethod.stripe_payment_method_id,
        confirm: true,
        off_session: true,
        metadata: {
          payment_plan_id: paymentPlanId,
          customer_id: plan.customer_id,
          type: 'early_payoff',
        },
      },
      { idempotencyKey }
    );

    if (paymentIntent.status !== 'succeeded') {
      throw new Error('Payment failed');
    }

    // Record transaction
    const { data: transaction } = await supabase
      .from('payment_transactions')
      .insert({
        customer_id: plan.customer_id,
        payment_method_id: plan.payment_method_id,
        payment_plan_id: plan.id,
        invoice_id: plan.invoice_id,
        stripe_payment_intent_id: paymentIntent.id,
        type: 'installment',
        amount: payoffCalc.payoff_amount,
        currency: 'usd',
        status: 'succeeded',
        idempotency_key: idempotencyKey,
        initiated_at: new Date().toISOString(),
        processed_at: new Date().toISOString(),
      })
      .select()
      .single();

    // Mark all pending installments as paid
    await supabase
      .from('payment_installments')
      .update({
        status: 'paid',
        paid_at: new Date().toISOString(),
        payment_transaction_id: transaction?.id,
      })
      .eq('payment_plan_id', paymentPlanId)
      .eq('status', 'pending');

    // Mark plan as completed
    await supabase
      .from('payment_plans')
      .update({
        status: 'completed',
        remaining_balance: 0,
        updated_at: new Date().toISOString(),
      })
      .eq('id', paymentPlanId);

    return {
      success: true,
      transaction_id: transaction?.id,
    };
  } catch (error) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Early payoff failed');
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Payoff failed',
    };
  }
}

/**
 * Get payment plan schedule
 * Returns complete amortization schedule
 */
export async function getPaymentSchedule(paymentPlanId: string): Promise<PaymentScheduleItem[]> {
  const supabase = createClient();

  try {
    const { data, error } = await supabase.rpc('calculate_payment_plan_schedule', {
      plan_id: paymentPlanId,
    });

    if (error) {
      logger.error({ error: error.message || error, stack: error.stack }, 'Failed to get payment schedule');
      return [];
    }

    return data || [];
  } catch (error) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Failed to get payment schedule');
    return [];
  }
}

/**
 * Helper: Calculate total interest
 */
function calculateTotalInterest(
  principal: number,
  annualRate: number,
  numberOfPayments: number,
  frequency: string
): number {
  if (annualRate === 0) return 0;

  // Convert annual rate to rate per period
  const periodsPerYear = getPeriodsPerYear(frequency);
  const ratePerPeriod = annualRate / 100 / periodsPerYear;

  // Simple interest calculation
  const totalInterest = principal * ratePerPeriod * numberOfPayments;

  return Number(totalInterest.toFixed(2));
}

/**
 * Helper: Get frequency in days
 */
function getFrequencyDays(frequency: string): number {
  switch (frequency) {
    case 'weekly':
      return 7;
    case 'biweekly':
      return 14;
    case 'monthly':
      return 30;
    default:
      return 30;
  }
}

/**
 * Helper: Get periods per year
 */
function getPeriodsPerYear(frequency: string): number {
  switch (frequency) {
    case 'weekly':
      return 52;
    case 'biweekly':
      return 26;
    case 'monthly':
      return 12;
    default:
      return 12;
  }
}

/**
 * Helper: Calculate next due date
 */
function calculateNextDueDate(currentDate: Date, frequency: string): Date {
  const next = new Date(currentDate);

  switch (frequency) {
    case 'weekly':
      next.setDate(next.getDate() + 7);
      break;
    case 'biweekly':
      next.setDate(next.getDate() + 14);
      break;
    case 'monthly':
      next.setMonth(next.getMonth() + 1);
      break;
  }

  return next;
}

/**
 * Helper: Calculate final payment date
 */
function calculateFinalPaymentDate(
  firstPaymentDate: Date,
  frequency: string,
  numberOfInstallments: number
): Date {
  let date = new Date(firstPaymentDate);

  for (let i = 1; i < numberOfInstallments; i++) {
    date = calculateNextDueDate(date, frequency);
  }

  return date;
}
