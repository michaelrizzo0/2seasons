#!/bin/bash

##
# Security Audit Script
# Runs comprehensive security checks on the application
##

set -e

echo "🔒 Running Security Audit..."
echo "=============================="
echo ""

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Track overall status
SECURITY_ISSUES=0

# 1. NPM Audit
echo "1️⃣  Running npm audit..."
if npm audit --audit-level=moderate; then
    echo -e "${GREEN}✅ No moderate or higher vulnerabilities found${NC}"
else
    echo -e "${RED}❌ Vulnerabilities found in dependencies${NC}"
    SECURITY_ISSUES=$((SECURITY_ISSUES + 1))
fi
echo ""

# 2. Check for secrets in code
echo "2️⃣  Scanning for exposed secrets..."
if command -v gitleaks &> /dev/null; then
    if gitleaks detect --no-git --verbose; then
        echo -e "${GREEN}✅ No secrets found${NC}"
    else
        echo -e "${RED}❌ Potential secrets found in code${NC}"
        SECURITY_ISSUES=$((SECURITY_ISSUES + 1))
    fi
else
    echo -e "${YELLOW}⚠️  gitleaks not installed, skipping secret scan${NC}"
    echo "   Install with: brew install gitleaks"
fi
echo ""

# 3. Check environment variables
echo "3️⃣  Checking environment variables..."
ENV_ISSUES=0

if [ ! -f ".env.local" ]; then
    echo -e "${YELLOW}⚠️  .env.local file not found${NC}"
else
    # Check for required secure variables
    REQUIRED_VARS=(
        "JWT_SECRET"
        "DATA_ENCRYPTION_KEY"
        "SUPABASE_SERVICE_ROLE_KEY"
    )

    for var in "${REQUIRED_VARS[@]}"; do
        if ! grep -q "^${var}=" .env.local; then
            echo -e "${RED}❌ Missing required variable: ${var}${NC}"
            ENV_ISSUES=$((ENV_ISSUES + 1))
        fi
    done

    # Check for weak secrets
    if grep -q "JWT_SECRET=.*your-super-secret" .env.local; then
        echo -e "${RED}❌ Default JWT_SECRET detected - change it!${NC}"
        ENV_ISSUES=$((ENV_ISSUES + 1))
    fi

    if [ $ENV_ISSUES -eq 0 ]; then
        echo -e "${GREEN}✅ Environment variables configured${NC}"
    else
        SECURITY_ISSUES=$((SECURITY_ISSUES + ENV_ISSUES))
    fi
fi
echo ""

# 4. Check for outdated dependencies
echo "4️⃣  Checking for outdated dependencies..."
if npm outdated --long | grep -E "(Major|Minor)" > /dev/null; then
    echo -e "${YELLOW}⚠️  Some dependencies are outdated${NC}"
    npm outdated --long | head -20
    echo ""
    echo "Run 'npm update' to update minor versions"
    echo "Review major version changes before updating"
else
    echo -e "${GREEN}✅ All dependencies are up to date${NC}"
fi
echo ""

# 5. Check file permissions
echo "5️⃣  Checking sensitive file permissions..."
PERM_ISSUES=0

if [ -f ".env.local" ]; then
    PERM=$(stat -f "%A" .env.local 2>/dev/null || stat -c "%a" .env.local 2>/dev/null)
    if [ "$PERM" != "600" ] && [ "$PERM" != "400" ]; then
        echo -e "${YELLOW}⚠️  .env.local has permissive permissions ($PERM)${NC}"
        echo "   Run: chmod 600 .env.local"
        PERM_ISSUES=$((PERM_ISSUES + 1))
    fi
fi

if [ -d "node_modules" ]; then
    # Check for suspicious files in node_modules
    SUSPICIOUS=$(find node_modules -name "*.env" -o -name "*.pem" -o -name "*.key" 2>/dev/null | wc -l)
    if [ "$SUSPICIOUS" -gt 0 ]; then
        echo -e "${RED}❌ Found $SUSPICIOUS suspicious files in node_modules${NC}"
        PERM_ISSUES=$((PERM_ISSUES + 1))
    fi
fi

if [ $PERM_ISSUES -eq 0 ]; then
    echo -e "${GREEN}✅ File permissions OK${NC}"
else
    SECURITY_ISSUES=$((SECURITY_ISSUES + PERM_ISSUES))
fi
echo ""

# 6. Check for common security misconfigurations
echo "6️⃣  Checking for security misconfigurations..."
CONFIG_ISSUES=0

# Check if HTTPS is enforced in production
if grep -r "http://" src/app/api --include="*.ts" | grep -v "localhost" | grep -v "127.0.0.1" > /dev/null; then
    echo -e "${YELLOW}⚠️  Found HTTP URLs in API code (should use HTTPS)${NC}"
    CONFIG_ISSUES=$((CONFIG_ISSUES + 1))
fi

# Check for console.log in production code
if grep -r "console\.log" src/app --include="*.ts" --include="*.tsx" | grep -v "__tests__" | wc -l | grep -v "^0$" > /dev/null; then
    echo -e "${YELLOW}⚠️  Found console.log statements in production code${NC}"
    echo "   Consider using proper logging service"
fi

# Check for eval() usage
if grep -r "eval(" src --include="*.ts" --include="*.tsx" > /dev/null; then
    echo -e "${RED}❌ Found eval() usage - potential security risk${NC}"
    CONFIG_ISSUES=$((CONFIG_ISSUES + 1))
fi

if [ $CONFIG_ISSUES -eq 0 ]; then
    echo -e "${GREEN}✅ No security misconfigurations detected${NC}"
else
    SECURITY_ISSUES=$((SECURITY_ISSUES + CONFIG_ISSUES))
fi
echo ""

# 7. OWASP Dependency Check (if available)
echo "7️⃣  OWASP Dependency Check..."
if command -v dependency-check &> /dev/null; then
    dependency-check --project "2seasons" --scan . --format HTML --out ./test-results
    echo -e "${GREEN}✅ OWASP dependency check complete${NC}"
    echo "   Report: ./test-results/dependency-check-report.html"
else
    echo -e "${YELLOW}⚠️  OWASP dependency-check not installed${NC}"
    echo "   Install from: https://jeremylong.github.io/DependencyCheck/"
fi
echo ""

# 8. Check for security headers configuration
echo "8️⃣  Checking security headers configuration..."
if grep -r "Content-Security-Policy\|X-Frame-Options\|X-Content-Type-Options" src/app --include="*.ts" > /dev/null; then
    echo -e "${GREEN}✅ Security headers configured${NC}"
else
    echo -e "${YELLOW}⚠️  Security headers not found in code${NC}"
    echo "   Consider adding: CSP, X-Frame-Options, X-Content-Type-Options"
fi
echo ""

# 9. Check SSL/TLS configuration
echo "9️⃣  Checking SSL/TLS configuration..."
if [ -f "next.config.js" ] || [ -f "next.config.ts" ]; then
    if grep -q "strictTransportSecurity" next.config.* 2>/dev/null; then
        echo -e "${GREEN}✅ HSTS configured${NC}"
    else
        echo -e "${YELLOW}⚠️  HSTS not configured${NC}"
        echo "   Add Strict-Transport-Security header"
    fi
else
    echo -e "${YELLOW}⚠️  Next.js config not found${NC}"
fi
echo ""

# 10. Summary
echo "=============================="
echo "Security Audit Complete"
echo "=============================="
echo ""

if [ $SECURITY_ISSUES -eq 0 ]; then
    echo -e "${GREEN}✅ No critical security issues found!${NC}"
    echo ""
    exit 0
else
    echo -e "${RED}❌ Found $SECURITY_ISSUES security issue(s)${NC}"
    echo ""
    echo "Please review and fix the issues above before deploying to production."
    echo ""
    exit 1
fi
