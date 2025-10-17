#!/bin/bash
# Run Supabase migrations manually
# Usage: ./run-migrations.sh [project-ref]

set -e

# Colors for output
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m' # No Color

echo -e "${GREEN}2 Seasons HVAC - Database Migration Runner${NC}"
echo "=========================================="
echo ""

# Check if supabase CLI is installed
if ! command -v supabase &> /dev/null; then
    echo -e "${RED}Error: Supabase CLI not found${NC}"
    echo "Install with: npm install -g supabase"
    exit 1
fi

# Get project ref from argument or prompt
if [ -z "$1" ]; then
    echo -e "${YELLOW}Enter your Supabase project reference:${NC}"
    read -r PROJECT_REF
else
    PROJECT_REF=$1
fi

if [ -z "$PROJECT_REF" ]; then
    echo -e "${RED}Error: Project reference required${NC}"
    exit 1
fi

echo ""
echo -e "${GREEN}Step 1: Linking to project...${NC}"
supabase link --project-ref "$PROJECT_REF"

echo ""
echo -e "${GREEN}Step 2: Running migrations...${NC}"
supabase db push

echo ""
echo -e "${GREEN}Step 3: Verifying tables...${NC}"
TABLES=$(supabase db list 2>&1 | grep -E "customers|addresses|technicians|service_areas|approved_zips|bookings|otp_codes" | wc -l)

if [ "$TABLES" -ge 7 ]; then
    echo -e "${GREEN}✓ All tables created successfully!${NC}"
else
    echo -e "${YELLOW}⚠ Warning: Expected 7 tables, found $TABLES${NC}"
fi

echo ""
echo -e "${GREEN}Migration complete!${NC}"
echo ""
echo "Next steps:"
echo "1. Seed initial data (service areas, ZIPs)"
echo "2. Create technician accounts"
echo "3. Test RLS policies"
echo "4. Set up cron jobs for maintenance"
echo ""
echo "Documentation: ./supabase/README.md"
