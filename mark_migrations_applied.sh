#!/bin/bash
# Script to mark old migrations as applied via Supabase CLI

echo "Marking old migrations as applied..."

# Mark each old migration as applied
npx supabase migration repair 20241014000002 --status applied --database postgres://postgres.uugszilvvcrjtcwkpdqc:Rizzo2seasons!@aws-0-us-east-1.pooler.supabase.com:6543/postgres
npx supabase migration repair 20241014000003 --status applied --database postgres://postgres.uugszilvvcrjtcwkpdqc:Rizzo2seasons!@aws-0-us-east-1.pooler.supabase.com:6543/postgres
npx supabase migration repair 20241014000004 --status applied --database postgres://postgres.uugszilvvcrjtcwkpdqc:Rizzo2seasons!@aws-0-us-east-1.pooler.supabase.com:6543/postgres
npx supabase migration repair 20241014000005 --status applied --database postgres://postgres.uugszilvvcrjtcwkpdqc:Rizzo2seasons!@aws-0-us-east-1.pooler.supabase.com:6543/postgres
npx supabase migration repair 20241014000006 --status applied --database postgres://postgres.uugszilvvcrjtcwkpdqc:Rizzo2seasons!@aws-0-us-east-1.pooler.supabase.com:6543/postgres
npx supabase migration repair 20241014000007 --status applied --database postgres://postgres.uugszilvvcrjtcwkpdqc:Rizzo2seasons!@aws-0-us-east-1.pooler.supabase.com:6543/postgres
npx supabase migration repair 20251013092040 --status applied --database postgres://postgres.uugszilvvcrjtcwkpdqc:Rizzo2seasons!@aws-0-us-east-1.pooler.supabase.com:6543/postgres
npx supabase migration repair 20251014000001 --status applied --database postgres://postgres.uugszilvvcrjtcwkpdqc:Rizzo2seasons!@aws-0-us-east-1.pooler.supabase.com:6543/postgres
npx supabase migration repair 20251014000002 --status applied --database postgres://postgres.uugszilvvcrjtcwkpdqc:Rizzo2seasons!@aws-0-us-east-1.pooler.supabase.com:6543/postgres
npx supabase migration repair 20251014000003 --status applied --database postgres://postgres.uugszilvvcrjtcwkpdqc:Rizzo2seasons!@aws-0-us-east-1.pooler.supabase.com:6543/postgres
npx supabase migration repair 20251015000001 --status applied --database postgres://postgres.uugszilvvcrjtcwkpdqc:Rizzo2seasons!@aws-0-us-east-1.pooler.supabase.com:6543/postgres

echo "Done! Now you can apply only the new feature migrations."
