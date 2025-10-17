/**
 * API Connection Testing
 * POST /api/employee/settings/api/[service]/test
 */

import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseAdmin } from '@/lib/supabase-admin';
import { testUSPSConnection } from '@/lib/usps/usps-api';
import { logger } from '@/lib/logger';

export const dynamic = 'force-dynamic';

interface RouteParams {
  params: Promise<{
    service: string;
  }>;
}

/**
 * Test service connection
 */
export async function POST(
  request: NextRequest,
  { params }: RouteParams
) {
  try {
    const { service } = await params;
    const employeeId = request.headers.get('x-employee-id');

    if (!employeeId) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const supabase = getSupabaseAdmin();

    let testResult: { success: boolean; error?: string; details?: any } = {
      success: false,
      error: 'Test not implemented for this service',
    };

    // Run service-specific tests
    switch (service) {
      case 'usps':
        testResult = await testUSPSConnection();
        break;

      case 'stripe':
        // Test Stripe connection
        try {
          const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY);
          await stripe.balance.retrieve();
          testResult = { success: true, details: { message: 'Stripe API connected successfully' } };
        } catch (error: any) {
          testResult = { success: false, error: error.message };
        }
        break;

      case 'twilio':
        // Test Twilio connection
        try {
          const twilio = require('twilio');
          const client = twilio(
            process.env.TWILIO_ACCOUNT_SID,
            process.env.TWILIO_AUTH_TOKEN
          );
          const account = await client.api.accounts(process.env.TWILIO_ACCOUNT_SID).fetch();
          testResult = {
            success: true,
            details: {
              message: 'Twilio API connected successfully',
              accountStatus: account.status
            }
          };
        } catch (error: any) {
          testResult = { success: false, error: error.message };
        }
        break;

      case 'plaid':
        // Test Plaid connection
        try {
          const { Configuration, PlaidApi, PlaidEnvironments } = require('plaid');
          const configuration = new Configuration({
            basePath: PlaidEnvironments[process.env.PLAID_ENV || 'sandbox'],
            baseOptions: {
              headers: {
                'PLAID-CLIENT-ID': process.env.PLAID_CLIENT_ID,
                'PLAID-SECRET': process.env.PLAID_SECRET,
              },
            },
          });
          const client = new PlaidApi(configuration);

          // Simple health check - try to create a link token
          await client.linkTokenCreate({
            user: { client_user_id: 'test-connection' },
            client_name: '2Seasons HVAC',
            products: ['auth'],
            country_codes: ['US'],
            language: 'en',
          });

          testResult = { success: true, details: { message: 'Plaid API connected successfully' } };
        } catch (error: any) {
          testResult = { success: false, error: error.message };
        }
        break;

      case 'google_maps':
        // Test Google Maps API
        try {
          const response = await fetch(
            `https://maps.googleapis.com/maps/api/geocode/json?address=Lake+Geneva+WI&key=${process.env.GOOGLE_MAPS_API_KEY}`
          );
          const data = await response.json();

          if (data.status === 'OK') {
            testResult = { success: true, details: { message: 'Google Maps API connected successfully' } };
          } else {
            testResult = { success: false, error: data.error_message || data.status };
          }
        } catch (error: any) {
          testResult = { success: false, error: error.message };
        }
        break;

      case 'resend':
        // Test Resend API
        try {
          const { Resend } = require('resend');
          const resend = new Resend(process.env.RESEND_API_KEY);

          // Just test API key validity (don't send actual email)
          const response = await fetch('https://api.resend.com/emails', {
            method: 'POST',
            headers: {
              'Authorization': `Bearer ${process.env.RESEND_API_KEY}`,
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              from: 'test@test.com',
              to: 'test@test.com',
              subject: 'Test',
              html: 'Test'
            }),
          });

          // Check if we get a proper error (not auth error)
          const result = await response.json();
          if (response.status === 401 || response.status === 403) {
            testResult = { success: false, error: 'Invalid API key' };
          } else {
            testResult = { success: true, details: { message: 'Resend API connected successfully' } };
          }
        } catch (error: any) {
          testResult = { success: false, error: error.message };
        }
        break;

      default:
        testResult = { success: false, error: 'Unknown service' };
    }

    // Update configuration with test results
    await supabase
      .from('api_configurations')
      .update({
        last_test_at: new Date().toISOString(),
        last_test_result: testResult,
      })
      .eq('service_name', service);

    return NextResponse.json({
      success: testResult.success,
      result: testResult,
      tested_at: new Date().toISOString(),
    });

  } catch (error: any) {
    logger.error({ error: error.message || error, stack: error.stack }, '[API Test] Error');

    return NextResponse.json(
      {
        success: false,
        error: 'Test failed',
        details: error.message
      },
      { status: 500 }
    );
  }
}
