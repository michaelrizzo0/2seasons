-- Bypass triggers by setting session replication role
SET session_replication_role = replica;

-- Add password hash to admin customer account
UPDATE customers
SET password_hash = '$2b$10$bUqsnx46fBk0RHLO5GT2PufgqJUModjxmRqvZ1y6TKYZnvVZQvhg.'
WHERE email = 'admin@2seasons.com';

-- Reset session replication role
SET session_replication_role = DEFAULT;
