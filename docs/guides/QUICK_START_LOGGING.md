# Quick Start Guide - Structured Logging

## Import the Logger

```typescript
import { logger } from '@/lib/logger';
```

## Basic Usage

### Error Logging (Production Critical)
```typescript
try {
  // Your code
} catch (error) {
  logger.error({ 
    error: error.message, 
    stack: error.stack,
    userId 
  }, 'Failed to process payment');
}
```

### Info Logging (Production Events)
```typescript
logger.info({ 
  userId, 
  bookingId, 
  amount 
}, 'Booking created successfully');
```

### Debug Logging (Development Only)
```typescript
if (process.env.NODE_ENV === 'development') {
  logger.debug({ data: someVariable }, 'Processing data');
}
```

### Warning Logging
```typescript
logger.warn({ 
  userId, 
  attempts: 3 
}, 'Rate limit approaching');
```

## Specialized Loggers

### API Request/Response
```typescript
import { logRequest, logResponse } from '@/lib/logger';

// At start of API route
const requestId = logRequest(request);

// At end of API route
const duration = Date.now() - startTime;
logResponse(requestId, response, duration);
```

### Security Events
```typescript
import { logSecurityEvent } from '@/lib/logger';

logSecurityEvent(
  'failed_login_attempt',
  userId,
  ipAddress,
  { attempts: 3 }
);
```

### Payment Events
```typescript
import { logPaymentEvent } from '@/lib/logger';

logPaymentEvent(
  'payment_success',
  amount,
  'usd',
  customerId,
  invoiceId,
  { method: 'card' }
);
```

### Business Events
```typescript
import { logBusinessEvent } from '@/lib/logger';

logBusinessEvent(
  'subscription_created',
  userId,
  { plan: 'monthly', amount: 99 }
);
```

### Audit Logging (Compliance)
```typescript
import { logAudit } from '@/lib/logger';

logAudit(
  'update',
  userId,
  'invoices',
  invoiceId,
  { before: { status: 'draft' }, after: { status: 'sent' } }
);
```

### Performance Tracking
```typescript
import { timeOperation } from '@/lib/logger';

const result = await timeOperation(
  'database-query',
  async () => {
    return await db.query('SELECT * FROM users');
  },
  { table: 'users' }
);
```

## Migration from console.*

### Before
```typescript
console.error('Error:', error);
console.log('Debug info:', data);
console.warn('Warning:', message);
```

### After
```typescript
// Errors - always log
logger.error({ error: error.message, stack: error.stack }, 'Error occurred');

// Debug - only in development
if (process.env.NODE_ENV === 'development') {
  logger.debug({ data }, 'Debug info');
}

// Warnings - always log
logger.warn({ message }, 'Warning');
```

## What Gets Automatically Redacted

The logger **automatically** redacts these fields:
- `password`
- `token`
- `secret`
- `api_key`, `apiKey`
- `authorization`
- `cookie`
- `jwt`
- `ssn`
- `creditCard`, `cardNumber`

Example:
```typescript
logger.info({ 
  user: 'john@example.com', 
  password: 'secret123'  // Will show as [REDACTED]
});
```

## Log Levels (in order)

1. `logger.fatal()` - Application crashes
2. `logger.error()` - Errors requiring attention
3. `logger.warn()` - Warnings
4. `logger.info()` - Important info (default in prod)
5. `logger.debug()` - Debug info (default in dev)
6. `logger.trace()` - Detailed traces

## Environment Configuration

- **Production**: Logs `info` and above as JSON
- **Development**: Logs `debug` and above with pretty colors
- **Test**: Silent (no logs)

## Common Patterns

### API Route Handler
```typescript
export async function POST(request: NextRequest) {
  const startTime = Date.now();
  const requestId = logRequest(request);
  
  try {
    // Your logic here
    
    logger.info({ requestId, userId }, 'Request processed successfully');
    logResponse(requestId, response, Date.now() - startTime);
    
    return NextResponse.json({ success: true });
  } catch (error) {
    logger.error({ 
      requestId, 
      error: error.message, 
      stack: error.stack 
    }, 'Request failed');
    
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
```

### Database Operation
```typescript
const users = await timeOperation('fetch-users', async () => {
  return await db.users.findMany({ where: { active: true } });
}, { operation: 'findMany', table: 'users' });
```

### Payment Processing
```typescript
try {
  const payment = await stripe.charges.create(chargeData);
  
  logPaymentEvent(
    'payment_success',
    payment.amount / 100,
    payment.currency,
    customerId,
    invoiceId,
    { paymentMethod: payment.payment_method }
  );
} catch (error) {
  logger.error({ 
    error: error.message,
    customerId,
    amount 
  }, 'Payment failed');
  
  logPaymentEvent(
    'payment_failed',
    amount,
    'usd',
    customerId,
    invoiceId,
    { reason: error.message }
  );
}
```

## Tips

1. **Always include context** - Add relevant IDs and data
2. **Use structured data** - Log objects, not strings
3. **Be descriptive** - Clear messages help debugging
4. **Don't log sensitive data** - It's auto-redacted but be cautious
5. **Use appropriate levels** - Error for errors, info for events
6. **Wrap debug logs** - Use environment checks for debug logs

## DO's and DON'Ts

### DO:
```typescript
✅ logger.error({ error: err.message, userId }, 'Payment failed');
✅ logger.info({ bookingId, amount }, 'Booking created');
✅ if (process.env.NODE_ENV === 'development') { logger.debug({ data }); }
```

### DON'T:
```typescript
❌ console.log('Debug info');
❌ logger.error('Generic error');  // Missing context
❌ logger.debug('Debug');  // Not wrapped in dev check
```

## Viewing Logs

### Development
Logs appear in terminal with colors:
```
[INFO] 12:34:56 Booking created
  bookingId: "booking_123"
  amount: 150
```

### Production
Logs are JSON for log aggregation:
```json
{"level":"info","time":"2025-10-13T12:34:56.789Z","bookingId":"booking_123","amount":150,"msg":"Booking created"}
```

## Resources

- Full documentation: `/src/lib/logger.ts`
- Migration reports:
  - `LOGGING_MIGRATION_SUMMARY.md`
  - `LOGGING_MIGRATION_DETAILS.md`
  - `CONSOLE_LOGGING_REMOVED.md`
- Migration script: `/scripts/replace-console-logs.js`

## Support

For questions or issues with logging:
1. Check the logger source code: `src/lib/logger.ts`
2. Review migration reports in project root
3. Test in development environment first
