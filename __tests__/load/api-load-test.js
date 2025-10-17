/**
 * k6 Load Testing Script for API Endpoints
 * Tests API performance under various load conditions
 *
 * Run with: k6 run __tests__/load/api-load-test.js
 */

import http from 'k6/http';
import { check, sleep, group } from 'k6';
import { Rate, Trend } from 'k6/metrics';

// Custom metrics
const errorRate = new Rate('errors');
const appointmentCreationTime = new Trend('appointment_creation_time');
const invoiceCreationTime = new Trend('invoice_creation_time');

// Configuration
export const options = {
  stages: [
    { duration: '2m', target: 10 },   // Ramp up to 10 users
    { duration: '5m', target: 10 },   // Stay at 10 users for 5 minutes
    { duration: '2m', target: 50 },   // Ramp up to 50 users
    { duration: '5m', target: 50 },   // Stay at 50 users for 5 minutes
    { duration: '2m', target: 100 },  // Ramp up to 100 users
    { duration: '5m', target: 100 },  // Stay at 100 users for 5 minutes
    { duration: '5m', target: 0 },    // Ramp down to 0 users
  ],
  thresholds: {
    http_req_duration: ['p(95)<500'], // 95% of requests should be below 500ms
    http_req_failed: ['rate<0.05'],   // Error rate should be less than 5%
    errors: ['rate<0.1'],             // Custom error rate should be less than 10%
  },
};

const BASE_URL = __ENV.API_BASE_URL || 'http://localhost:3000';
const AUTH_TOKEN = __ENV.AUTH_TOKEN || '';

// Helper function to get auth headers
function getHeaders() {
  return {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${AUTH_TOKEN}`,
  };
}

export default function () {
  group('Authentication', () => {
    const loginRes = http.post(
      `${BASE_URL}/api/auth/login`,
      JSON.stringify({
        email: 'test@example.com',
        password: 'Test123!@#',
      }),
      { headers: { 'Content-Type': 'application/json' } }
    );

    check(loginRes, {
      'login status is 200': (r) => r.status === 200,
      'login has token': (r) => r.json('token') !== undefined,
    }) || errorRate.add(1);

    sleep(1);
  });

  group('Customer Data Export (GDPR)', () => {
    const exportRes = http.post(
      `${BASE_URL}/api/customer/export-data`,
      JSON.stringify({
        customerId: 'test-customer-id',
        format: 'json',
      }),
      { headers: getHeaders() }
    );

    check(exportRes, {
      'export status is 200': (r) => r.status === 200,
      'export has data': (r) => r.json('personalInfo') !== undefined,
    }) || errorRate.add(1);

    sleep(1);
  });

  group('Appointments', () => {
    // List appointments
    const listRes = http.get(`${BASE_URL}/api/appointments`, {
      headers: getHeaders(),
    });

    check(listRes, {
      'list appointments status is 200': (r) => r.status === 200,
      'list has appointments': (r) => Array.isArray(r.json()),
    }) || errorRate.add(1);

    // Create appointment
    const createStart = Date.now();
    const createRes = http.post(
      `${BASE_URL}/api/appointments`,
      JSON.stringify({
        customerId: 'test-customer-id',
        serviceType: 'maintenance',
        date: new Date(Date.now() + 86400000).toISOString(),
        startTime: '09:00',
        endTime: '10:00',
        technicianId: 'test-technician-id',
      }),
      { headers: getHeaders() }
    );

    const createDuration = Date.now() - createStart;
    appointmentCreationTime.add(createDuration);

    check(createRes, {
      'create appointment status is 201': (r) => r.status === 201,
      'create appointment has id': (r) => r.json('id') !== undefined,
    }) || errorRate.add(1);

    sleep(1);
  });

  group('Invoices', () => {
    // List invoices
    const listRes = http.get(`${BASE_URL}/api/invoices`, {
      headers: getHeaders(),
    });

    check(listRes, {
      'list invoices status is 200': (r) => r.status === 200,
      'list has invoices': (r) => Array.isArray(r.json()),
    }) || errorRate.add(1);

    // Create invoice
    const createStart = Date.now();
    const createRes = http.post(
      `${BASE_URL}/api/invoices`,
      JSON.stringify({
        customerId: 'test-customer-id',
        lineItems: [
          {
            description: 'HVAC Maintenance',
            quantity: 1,
            unitPrice: 150.0,
          },
        ],
        paymentTerms: 'net30',
      }),
      { headers: getHeaders() }
    );

    const createDuration = Date.now() - createStart;
    invoiceCreationTime.add(createDuration);

    check(createRes, {
      'create invoice status is 201': (r) => r.status === 201,
      'create invoice has id': (r) => r.json('id') !== undefined,
    }) || errorRate.add(1);

    sleep(1);
  });

  group('Customers', () => {
    // List customers
    const listRes = http.get(`${BASE_URL}/api/customers`, {
      headers: getHeaders(),
    });

    check(listRes, {
      'list customers status is 200': (r) => r.status === 200,
      'list has customers': (r) => Array.isArray(r.json()),
    }) || errorRate.add(1);

    // Get customer details
    const detailsRes = http.get(`${BASE_URL}/api/customers/test-customer-id`, {
      headers: getHeaders(),
    });

    check(detailsRes, {
      'get customer status is 200': (r) => r.status === 200,
      'get customer has data': (r) => r.json('id') !== undefined,
    }) || errorRate.add(1);

    sleep(1);
  });

  group('Dashboard', () => {
    // Get dashboard stats
    const statsRes = http.get(`${BASE_URL}/api/dashboard/stats`, {
      headers: getHeaders(),
    });

    check(statsRes, {
      'dashboard stats status is 200': (r) => r.status === 200,
      'stats has data': (r) => r.json() !== undefined,
    }) || errorRate.add(1);

    sleep(1);
  });

  // Random sleep to simulate real user behavior
  sleep(Math.random() * 3 + 1);
}

export function handleSummary(data) {
  return {
    'test-results/load-test-summary.json': JSON.stringify(data),
    stdout: textSummary(data, { indent: ' ', enableColors: true }),
  };
}

function textSummary(data, opts) {
  const indent = opts.indent || '';
  const enableColors = opts.enableColors || false;

  let summary = `\n${indent}Load Test Summary\n${indent}================\n\n`;

  if (data.metrics.http_req_duration) {
    summary += `${indent}HTTP Request Duration:\n`;
    summary += `${indent}  avg: ${data.metrics.http_req_duration.values.avg.toFixed(2)}ms\n`;
    summary += `${indent}  min: ${data.metrics.http_req_duration.values.min.toFixed(2)}ms\n`;
    summary += `${indent}  max: ${data.metrics.http_req_duration.values.max.toFixed(2)}ms\n`;
    summary += `${indent}  p(95): ${data.metrics.http_req_duration.values['p(95)'].toFixed(2)}ms\n\n`;
  }

  if (data.metrics.http_reqs) {
    summary += `${indent}HTTP Requests:\n`;
    summary += `${indent}  total: ${data.metrics.http_reqs.values.count}\n`;
    summary += `${indent}  rate: ${data.metrics.http_reqs.values.rate.toFixed(2)}/s\n\n`;
  }

  if (data.metrics.errors) {
    summary += `${indent}Custom Error Rate:\n`;
    summary += `${indent}  rate: ${(data.metrics.errors.values.rate * 100).toFixed(2)}%\n\n`;
  }

  return summary;
}
