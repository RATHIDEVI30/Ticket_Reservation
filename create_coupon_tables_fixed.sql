-- Create coupons table
CREATE TABLE IF NOT EXISTS coupons (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  code VARCHAR(50) UNIQUE NOT NULL,
  discount_type VARCHAR(20) NOT NULL CHECK (discount_type IN ('percentage', 'fixed')),
  discount_value DECIMAL(10,2) NOT NULL,
  min_order_amount DECIMAL(10,2) DEFAULT 0,
  max_discount DECIMAL(10,2),
  usage_limit INTEGER DEFAULT 1,
  used_count INTEGER DEFAULT 0,
  is_active BOOLEAN DEFAULT true,
  expires_at TIMESTAMP WITH TIME ZONE,
  description TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create user_coupons table
CREATE TABLE IF NOT EXISTS user_coupons (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  coupon_id UUID NOT NULL REFERENCES coupons(id) ON DELETE CASCADE,
  used_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(user_id, coupon_id)
);

-- Create user_spin_history table
CREATE TABLE IF NOT EXISTS user_spin_history (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  spin_date DATE NOT NULL DEFAULT CURRENT_DATE,
  result VARCHAR(100),
  coupon_won_id UUID REFERENCES coupons(id),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(user_id, spin_date)
);

-- Insert some sample coupons
INSERT INTO coupons (code, discount_type, discount_value, min_order_amount, max_discount, usage_limit, description, expires_at) VALUES
  ('WELCOME10', 'percentage', 10.00, 50.00, 100.00, 1, 'Welcome coupon - 10% off', NOW() + INTERVAL '30 days'),
  ('SAVE50', 'fixed', 50.00, 200.00, 50.00, 1, 'Save ₹50 on orders above ₹200', NOW() + INTERVAL '15 days'),
  ('STUDENT20', 'percentage', 20.00, 100.00, 200.00, 1, 'Student discount - 20% off', NOW() + INTERVAL '60 days'),
  ('FIRSTTRIP', 'fixed', 25.00, 75.00, 25.00, 1, 'First trip discount - ₹25 off', NOW() + INTERVAL '30 days'),
  ('WEEKEND15', 'percentage', 15.00, 150.00, 150.00, 1, 'Weekend special - 15% off', NOW() + INTERVAL '7 days');

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_coupons_code ON coupons(code);
CREATE INDEX IF NOT EXISTS idx_coupons_active ON coupons(is_active, expires_at);
CREATE INDEX IF NOT EXISTS idx_user_coupons_user_id ON user_coupons(user_id);
CREATE INDEX IF NOT EXISTS idx_user_spin_history_user_date ON user_spin_history(user_id, spin_date);