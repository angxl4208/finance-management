-- 1. Create Residents Table
CREATE TABLE IF NOT EXISTS residents (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  flat_number TEXT UNIQUE NOT NULL,
  owner_name TEXT NOT NULL,
  mobile_number TEXT,
  payment_method TEXT CHECK (payment_method IN ('Bank Transfer', 'Cash')),
  payment_status TEXT CHECK (payment_status IN ('Paid', 'Pending', 'Overdue')),
  due_amount NUMERIC DEFAULT 3000,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 2. Create Payment History Table
CREATE TABLE IF NOT EXISTS payment_history (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  resident_id UUID REFERENCES residents(id) ON DELETE CASCADE,
  month TEXT NOT NULL,
  amount NUMERIC NOT NULL,
  paid_date TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  payment_method TEXT CHECK (payment_method IN ('Bank Transfer', 'Cash')),
  receipt_number TEXT UNIQUE NOT NULL
);

-- 3. Create Expenses Table
CREATE TABLE IF NOT EXISTS expenses (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  category TEXT NOT NULL,
  amount NUMERIC NOT NULL,
  date DATE DEFAULT CURRENT_DATE,
  type TEXT CHECK (type IN ('Fixed', 'Variable', 'EB', 'Lift')),
  description TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 4. Create Notifications Table
CREATE TABLE IF NOT EXISTS notifications (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  flat_number TEXT,
  owner_name TEXT,
  type TEXT CHECK (type IN ('Due Reminder', 'Overdue Reminder', 'Payment Confirmation', 'Announcement', 'Emergency')),
  message TEXT NOT NULL,
  timestamp TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  status TEXT DEFAULT 'Delivered'
);

-- Enable Row Level Security (RLS)
ALTER TABLE residents ENABLE ROW LEVEL SECURITY;
ALTER TABLE payment_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE expenses ENABLE ROW LEVEL SECURITY;
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;

-- Drop existing policies if they exist (to avoid conflict when re-running)
DO $$
BEGIN
    DROP POLICY IF EXISTS "Allow all access" ON residents;
    DROP POLICY IF EXISTS "Allow all access" ON payment_history;
    DROP POLICY IF EXISTS "Allow all access" ON expenses;
    DROP POLICY IF EXISTS "Allow all access" ON notifications;
END
$$;

-- Create simple policies (Allow all for now, assuming admin access)
CREATE POLICY "Allow all access" ON residents FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all access" ON payment_history FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all access" ON expenses FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all access" ON notifications FOR ALL USING (true) WITH CHECK (true);

-- Explicitly grant permissions to anon and authenticated roles
GRANT ALL ON ALL TABLES IN SCHEMA public TO anon, authenticated;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO anon, authenticated;
GRANT ALL ON ALL FUNCTIONS IN SCHEMA public TO anon, authenticated;
