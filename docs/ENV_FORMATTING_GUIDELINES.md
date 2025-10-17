# .env File Formatting Guidelines

## Overview
This document outlines the strict formatting rules for `.env` files to ensure compatibility with shell sourcing, Docker, Node.js, and the employee settings management system.

## Core Rules

### 1. **Quoting Values**

#### ✅ ALWAYS Quote if value contains:
- **Spaces**: `VALUE="hello world"`
- **Special characters**: `!`, `@`, `#`, `$`, `%`, `^`, `&`, `*`, `(`, `)`, `[`, `]`, `{`, `}`, `|`, `\`, `;`, `:`, `<`, `>`, `?`, `` ` ``, `~`
- **URLs with protocols**: `URL="https://example.com"`
- **Multi-word strings**: `NAME="2 Seasons Heating and Cooling"`
- **Email addresses**: `EMAIL="noreply@example.com"`
- **Paths with spaces**: `PATH="/Users/John Doe/Documents"`

#### ✅ Optional (but recommended) to quote:
- **Simple alphanumeric values**: `VALUE="abc123"` or `VALUE=abc123`
- **Numbers**: `PORT="3000"` or `PORT=3000`
- **Booleans**: `ENABLED="true"` or `ENABLED=true`

#### ❌ NEVER use inline comments on the same line as a value:
```bash
# ❌ WRONG - Will break shell sourcing
DATABASE_URL=postgres://localhost:5432 # My database

# ✅ CORRECT - Comments on their own lines
# My database connection
DATABASE_URL="postgres://localhost:5432"
```

### 2. **Comment Formatting**

```bash
# =======================
# SECTION HEADER
# =======================

# Single-line comment explaining the next variable
VARIABLE_NAME="value"

# Multi-line comment explaining
# a complex configuration setting
COMPLEX_SETTING="value"
```

### 3. **No Trailing or Inline Comments**

```bash
# ❌ WRONG
PORT=3000 # Application port
DATABASE_URL="postgres://..." # Production database

# ✅ CORRECT
# Application port
PORT=3000

# Production database
DATABASE_URL="postgres://..."
```

### 4. **Spacing and Organization**

```bash
# =======================
# SECTION NAME
# =======================

# Always use blank line after section header
VARIABLE_ONE="value1"

# Use blank line before comments for new variables
# This variable does X
VARIABLE_TWO="value2"

# Group related variables together without blank lines between them
API_KEY="key123"
API_SECRET="secret456"
API_URL="https://api.example.com"

# Blank line before new group
OTHER_SETTING="value"
```

### 5. **Variable Naming**

```bash
# ✅ Use SCREAMING_SNAKE_CASE
DATABASE_URL="..."
NEXT_PUBLIC_API_KEY="..."
SUPABASE_SERVICE_ROLE_KEY="..."

# ❌ Avoid other cases
databaseUrl="..."  # camelCase - WRONG
Database-Url="..."  # kebab-case - WRONG
```

### 6. **No Spaces Around `=`**

```bash
# ✅ CORRECT
PORT=3000
DATABASE_URL="postgres://..."

# ❌ WRONG
PORT = 3000
DATABASE_URL = "postgres://..."
```

### 7. **Boolean Values**

```bash
# Use lowercase true/false (preferred)
ENABLED=true
DEBUG=false

# Or quoted (also acceptable)
ENABLED="true"
DEBUG="false"
```

### 8. **Numbers**

```bash
# No quotes needed (but acceptable)
PORT=3000
TIMEOUT=5000

# Or quoted
PORT="3000"
TIMEOUT="5000"
```

### 9. **URLs and Connection Strings**

```bash
# ALWAYS quote URLs and connection strings
DATABASE_URL="postgresql://user:pass@host:5432/db"
API_ENDPOINT="https://api.example.com/v1"
WEBHOOK_URL="https://hooks.example.com/webhook/123"

# Even simple URLs should be quoted
BASE_URL="https://example.com"
```

### 10. **Multi-line Values**

❌ **NOT SUPPORTED** - .env files do not support true multi-line values
```bash
# This will NOT work
PRIVATE_KEY="-----BEGIN PRIVATE KEY-----
MIIEvQIBADANBgkqhkiG9w0BAQEFAASCBKcwggSjAgEAAoIBAQC7...
-----END PRIVATE KEY-----"
```

✅ **WORKAROUND** - Use escaped newlines or base64 encoding
```bash
# Option 1: Escaped newlines (may not work in all contexts)
PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\nMIIEvQIBADANBg...\n-----END PRIVATE KEY-----"

# Option 2: Base64 encode the value (RECOMMENDED)
PRIVATE_KEY_BASE64="LS0tLS1CRUdJTiBQUklWQVRFIEtFWS0tLS0tCk1JSUU..."
```

## Examples

### ✅ CORRECT .env File

```bash
# =======================
# DATABASE - Supabase
# =======================

# Public project URL
NEXT_PUBLIC_SUPABASE_URL="https://xxx.supabase.co"

# Public anon key (client-safe)
NEXT_PUBLIC_SUPABASE_ANON_KEY="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."

# Server-side only: service role key
SUPABASE_SERVICE_ROLE_KEY="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."

# =======================
# STRIPE
# =======================

# Public key for client-side
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY="pk_test_..."

# Secret key for server-side
STRIPE_SECRET_KEY="sk_test_..."

# =======================
# EMAIL (Resend)
# =======================

# API key
RESEND_API_KEY="re_..."

# From address (quoted because of @)
RESEND_FROM_EMAIL="noreply@example.com"

# From name (quoted because of spaces)
RESEND_FROM_NAME="2 Seasons Heating and Cooling"

# =======================
# TWILIO
# =======================

TWILIO_ACCOUNT_SID="ACxxxxxxxxxxxxxxxxx"
TWILIO_AUTH_TOKEN="xxxxxxxxxxxxxxxxxxx"

# Phone number (quoted because of +)
TWILIO_PHONE_NUMBER="+15555551234"

# =======================
# FEATURE FLAGS
# =======================

FEATURE_CUSTOMER_PORTAL=true
FEATURE_ONLINE_PAYMENTS=true
FEATURE_SMS_NOTIFICATIONS=false
```

### ❌ INCORRECT .env File

```bash
# ❌ Inline comments
PORT=3000 # Application port

# ❌ Spaces around =
DATABASE_URL = "postgres://..."

# ❌ Unquoted special characters
TWILIO_PHONE_NUMBER=+15555551234
EMAIL=noreply@example.com

# ❌ Unquoted URLs
API_URL=https://api.example.com

# ❌ Unquoted strings with spaces
COMPANY_NAME=2 Seasons HVAC

# ❌ camelCase variable names
databaseUrl="postgres://..."
```

## Shell Sourcing Compatibility

To ensure your `.env` file can be sourced in a shell:

```bash
# Test if your .env can be sourced
source .env

# Or for debugging
set -a
source .env
set +a
```

### Common Issues When Sourcing

1. **Inline comments break sourcing**
   ```bash
   # ❌ This will fail
   PORT=3000 # My port

   # ✅ This works
   # My port
   PORT=3000
   ```

2. **Unquoted special characters**
   ```bash
   # ❌ This will fail in shell
   EMAIL=test@example.com

   # ✅ This works
   EMAIL="test@example.com"
   ```

3. **Spaces in values**
   ```bash
   # ❌ This will only set NAME="Hello"
   NAME=Hello World

   # ✅ This works
   NAME="Hello World"
   ```

## Employee Settings Integration

When the employee settings system writes to `.env`, it follows these rules:

### Auto-Formatting Rules

1. **All values are quoted** - For maximum compatibility
2. **No inline comments** - Comments are placed on separate lines above the variable
3. **Proper escaping** - Special characters in values are properly escaped
4. **Alphabetical within sections** - Variables are sorted for easier reading
5. **Section preservation** - Existing sections and their comments are preserved

### Example of Auto-Generated .env Entry

```bash
# =======================
# STRIPE
# =======================

# Stripe publishable key for client-side payments
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY="pk_test_51..."

# Stripe secret key for server-side operations
STRIPE_SECRET_KEY="sk_test_51..."

# Webhook endpoint secret for verifying Stripe events
STRIPE_WEBHOOK_SECRET="whsec_..."
```

## Validation Rules

The system validates:

1. ✅ No inline comments (after `=` and value)
2. ✅ All special characters are quoted
3. ✅ URLs and emails are quoted
4. ✅ No spaces around `=`
5. ✅ Valid variable names (SCREAMING_SNAKE_CASE)
6. ✅ No duplicate variable names
7. ✅ Section headers follow format `# =======================`

## Common Pitfalls

### 1. Gmail Passwords with Special Characters

```bash
# ❌ WRONG - Special characters not quoted
GMAIL_PASSWORD=myP@ssw0rd!

# ✅ CORRECT
GMAIL_PASSWORD="myP@ssw0rd!"
```

### 2. Database URLs

```bash
# ❌ WRONG - Unquoted
DATABASE_URL=postgres://user:pass@localhost:5432/db

# ✅ CORRECT
DATABASE_URL="postgres://user:pass@localhost:5432/db"
```

### 3. JSON Values

```bash
# ❌ WRONG - JSON needs proper escaping
CONFIG={"key": "value"}

# ✅ CORRECT - Escape quotes or use single quotes outside
CONFIG="{\"key\": \"value\"}"

# ✅ ALTERNATIVE - Stringify and quote
CONFIG='{"key": "value"}'
```

### 4. Paths with Spaces

```bash
# ❌ WRONG
FILE_PATH=/Users/John Doe/Documents/file.txt

# ✅ CORRECT
FILE_PATH="/Users/John Doe/Documents/file.txt"
```

## Testing Your .env File

### Test 1: Shell Sourcing
```bash
# Try to source it
source .env && echo "SUCCESS: .env can be sourced" || echo "FAIL: .env has errors"
```

### Test 2: Node.js Parsing
```bash
# Create test file
cat > test.js << 'EOF'
require('dotenv').config();
console.log('✓ .env parsed successfully');
console.log('PORT:', process.env.PORT);
EOF

node test.js
```

### Test 3: Docker Compose
```yaml
# In docker-compose.yml
services:
  app:
    env_file:
      - .env
```

```bash
docker-compose config
```

## Best Practices

1. **Always use a .env.example** - Template file with dummy values
2. **Never commit .env to git** - Add to `.gitignore`
3. **Use descriptive comments** - Help your team understand each variable
4. **Group related variables** - Organize by service/feature
5. **Document required vs optional** - Mark which variables must be set
6. **Validate on startup** - Check all required variables are present
7. **Use consistent naming** - Follow the SCREAMING_SNAKE_CASE convention

## Migration from Old Format

If your .env has inline comments, run this command to fix it:

```bash
# Backup first
cp .env .env.backup

# Remove inline comments (basic sed command)
sed -i.bak '/^[A-Z]/s/\s*#.*$//' .env

# Or use the automated fixer
node scripts/fix-env-format.js
```

## References

- [dotenv package documentation](https://github.com/motdotla/dotenv)
- [Twelve-Factor App: Config](https://12factor.net/config)
- [Bash variable assignment rules](https://www.gnu.org/software/bash/manual/html_node/Shell-Parameters.html)

---

**Last Updated:** October 2025
**Version:** 1.0
**Maintained by:** 2 Seasons HVAC Development Team
