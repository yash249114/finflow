-- 012_razorpay_migration.sql
-- Migrates from Lemon Squeezy to Razorpay billing

-- Rename LemonSqueezy customer ID column to Razorpay
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.columns
               WHERE table_name = 'users' AND column_name = 'lemonsqueezy_customer_id')
       AND NOT EXISTS (SELECT 1 FROM information_schema.columns
               WHERE table_name = 'users' AND column_name = 'razorpay_customer_id') THEN
        ALTER TABLE users RENAME COLUMN lemonsqueezy_customer_id TO razorpay_customer_id;
    END IF;
END $$;
ALTER TABLE users ADD COLUMN IF NOT EXISTS razorpay_customer_id VARCHAR(255);

-- Add Razorpay-specific columns
ALTER TABLE users ADD COLUMN IF NOT EXISTS razorpay_order_id VARCHAR(255);
ALTER TABLE users ADD COLUMN IF NOT EXISTS razorpay_subscription_id VARCHAR(255);

-- Drop old LemonSqueezy index and create Razorpay index
DROP INDEX IF EXISTS idx_users_lemonsqueezy_customer_id;
CREATE INDEX IF NOT EXISTS idx_users_razorpay_customer_id ON users (razorpay_customer_id);
CREATE INDEX IF NOT EXISTS idx_users_razorpay_order_id ON users (razorpay_order_id);
