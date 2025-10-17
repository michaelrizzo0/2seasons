/**
 * k6 Spike Testing Script
 * Tests system behavior under sudden traffic spikes
 *
 * Run with: k6 run __tests__/load/spike-test.js
 */

import http from 'k6/http';
import { check, sleep } from 'k6';
import { Rate } from 'k6/metrics';

const errorRate = new Rate('errors');

export const options = {
  stages: [
    { duration: '1m', target: 10 },    // Normal load
    { duration: '30s', target: 500 },  // Sudden spike to 500 users
    { duration: '1m', target: 500 },   // Maintain spike
    { duration: '30s', target: 10 },   // Drop back to normal
    { duration: '2m', target: 10 },    // Recovery period
    { duration: '10s', target: 0 },    // Ramp down
  ],
  thresholds: {
    http_req_duration: ['p(99)<3000'], // 99% of requests should be below 3s during spike
    http_req_failed: ['rate<0.1'],     // Allow up to 10% error rate during spike
    errors: ['rate<0.15'],             // Custom error rate below 15%
  },
};

const BASE_URL = __ENV.API_BASE_URL || 'http://localhost:3000';

export default function () {
  const endpoints = [
    '/api/appointments',
    '/api/invoices',
    '/api/customers',
    '/api/dashboard/stats',
  ];

  const endpoint = endpoints[Math.floor(Math.random() * endpoints.length)];

  const res = http.get(`${BASE_URL}${endpoint}`);

  check(res, {
    'status is 200': (r) => r.status === 200,
    'response time OK': (r) => r.timings.duration < 3000,
  }) || errorRate.add(1);

  sleep(0.1); // Minimal sleep to maximize spike
}
