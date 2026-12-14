-- demo_account.sql
-- Upgrades the demo user to the top plan (MAX / Diamond) and loads ~6 months of realistic transactions.
-- Usage: psql "$DATABASE_URL" -v user_id=<supabase-user-uuid> -v email=<demo-email> -f infra/db/seed/demo_account.sql
-- Re-runnable: replaces only rows with source = 'demo'.

\set ON_ERROR_STOP on
BEGIN;

INSERT INTO users (id, email, password_hash, full_name, plan)
VALUES (:'user_id', :'email', '', 'Demo Founder', 'max')
ON CONFLICT (id) DO UPDATE SET email = EXCLUDED.email, full_name = EXCLUDED.full_name, plan = 'max';

UPDATE users SET
    subscription_status      = 'active',
    plan_name                = 'Diamond',
    variant_slug             = 'diamond',
    billing_cycle            = 'yearly',
    current_period_starts_at = NOW(),
    current_period_ends_at   = NOW() + INTERVAL '1 year',
    renews_at                = NOW() + INTERVAL '1 year',
    cancel_at_period_end     = FALSE,
    last_payment_status      = 'paid',
    last_payment_at          = NOW()
WHERE id = :'user_id';

DELETE FROM transactions WHERE user_id = :'user_id' AND source = 'demo';

-- Recurring monthly items for the last 6 months
INSERT INTO transactions (user_id, date, description, amount, category, source)
SELECT :'user_id', (date_trunc('month', CURRENT_DATE) - (m || ' months')::interval + (t.day_offset || ' days')::interval)::date,
       t.description, t.amount * (1 + (random() - 0.5) * t.jitter), t.category, 'demo'
FROM generate_series(0, 5) AS m
CROSS JOIN (VALUES
    (0,  'Client Payment - Acme Corp',        18500.00, 0.15, 'Revenue'),
    (9,  'Client Payment - Globex Ltd',       9200.00,  0.20, 'Revenue'),
    (17, 'Stripe Payout - SaaS subscriptions', 6400.00,  0.25, 'Revenue'),
    (0,  'Payroll - Engineering',            -14200.00, 0.02, 'Payroll'),
    (14, 'Payroll - Operations',              -5600.00, 0.02, 'Payroll'),
    (2,  'WeWork Office Rent',                -2400.00, 0.00, 'Office'),
    (4,  'AWS Monthly Bill',                  -1310.00, 0.30, 'Infrastructure'),
    (5,  'Vercel Pro',                          -120.00, 0.00, 'Infrastructure'),
    (6,  'GitHub Team',                         -84.00,  0.00, 'Infrastructure'),
    (8,  'Google Ads Campaign',                -1750.00, 0.40, 'Marketing'),
    (11, 'Freelance Designer - Upwork',         -950.00, 0.35, 'Contractors'),
    (12, 'Electricity & Internet',              -310.00, 0.15, 'Utilities'),
    (19, 'Team Lunch',                          -180.00, 0.50, 'Meals'),
    (23, 'Flight - Client Visit',               -640.00, 0.60, 'Travel')
) AS t(day_offset, description, amount, jitter, category)
WHERE (date_trunc('month', CURRENT_DATE) - (m || ' months')::interval + (t.day_offset || ' days')::interval)::date <= CURRENT_DATE;

-- One-off anomaly so anomaly detection has something to flag
INSERT INTO transactions (user_id, date, description, amount, category, source)
VALUES (:'user_id', CURRENT_DATE - 6, 'AWS Capacity Overrun - Unplanned', -4850.00, 'Infrastructure', 'demo');

COMMIT;

SELECT plan, plan_name, subscription_status,
       (SELECT COUNT(*) FROM transactions WHERE user_id = :'user_id' AND source = 'demo') AS demo_transactions
FROM users WHERE id = :'user_id';
