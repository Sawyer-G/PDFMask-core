/**
 * 订单表和积分系统表
 * 
 * 创建订单表、积分系统相关表
 */

-- ==================== 订单表 ====================

CREATE TYPE order_status AS ENUM (
  'pending',      -- 待支付
  'paid',         -- 已支付
  'processing',   -- 处理中
  'completed',    -- 已完成
  'failed',       -- 支付失败
  'cancelled',    -- 已取消
  'refunded'      -- 已退款
);

CREATE TYPE payment_provider AS ENUM (
  'stripe',
  'paddle',
  'zpay'
);

CREATE TABLE orders (
  id TEXT PRIMARY KEY,  -- 商户订单号（out_trade_no）
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  
  -- 订单信息
  order_type TEXT NOT NULL,  -- 'subscription' | 'credit_package' | 'product'
  product_name TEXT NOT NULL,
  product_id TEXT,  -- 产品ID（price_id 或 product_id）
  
  -- 金额信息
  amount DECIMAL(10, 2) NOT NULL,  -- 订单金额
  currency TEXT NOT NULL DEFAULT 'CNY',  -- 货币类型
  
  -- 支付信息
  payment_provider payment_provider NOT NULL,
  external_order_id TEXT,  -- 支付平台的订单号（如 zpay 的 trade_no）
  payment_method TEXT,  -- 支付方式（alipay, wxpay, card等）
  
  -- 订单状态
  status order_status NOT NULL DEFAULT 'pending',
  
  -- 关联信息
  subscription_id TEXT REFERENCES subscriptions(id),  -- 如果是订阅订单
  credit_package_id UUID,  -- 如果是积分包订单（引用 credit_packages）
  credits_amount INTEGER,  -- 如果是积分包，记录积分数量
  
  -- 元数据
  metadata JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  paid_at TIMESTAMP WITH TIME ZONE,  -- 支付时间
  completed_at TIMESTAMP WITH TIME ZONE  -- 完成时间
);

CREATE INDEX idx_orders_user_id ON orders(user_id);
CREATE INDEX idx_orders_status ON orders(status);
CREATE INDEX idx_orders_payment_provider ON orders(payment_provider);
CREATE INDEX idx_orders_external_order_id ON orders(external_order_id);
CREATE INDEX idx_orders_created_at ON orders(created_at DESC);

-- ==================== 扩展订阅表支持多支付平台 ====================

-- 添加支付平台相关字段到订阅表
ALTER TABLE subscriptions 
  ADD COLUMN IF NOT EXISTS payment_provider payment_provider,
  ADD COLUMN IF NOT EXISTS external_subscription_id TEXT,  -- 支付平台的订阅ID
  ADD COLUMN IF NOT EXISTS payment_method TEXT;  -- 支付方式

CREATE INDEX IF NOT EXISTS idx_subscriptions_payment_provider ON subscriptions(payment_provider);
CREATE INDEX IF NOT EXISTS idx_subscriptions_external_subscription_id ON subscriptions(external_subscription_id);

-- ==================== 积分系统表 ====================

-- 用户积分表
CREATE TABLE user_credits (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  
  -- 积分余额（分为不同类型）
  subscription_credits INTEGER NOT NULL DEFAULT 0,  -- 订阅积分
  purchased_credits INTEGER NOT NULL DEFAULT 0,      -- 购买积分
  gifted_credits INTEGER NOT NULL DEFAULT 0,         -- 赠送积分
  
  -- 总积分（计算字段，用于快速查询）
  total_credits INTEGER GENERATED ALWAYS AS (
    subscription_credits + purchased_credits + gifted_credits
  ) STORED,
  
  -- 元数据
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  
  UNIQUE(user_id)
);

CREATE INDEX idx_user_credits_user_id ON user_credits(user_id);
CREATE INDEX idx_user_credits_total ON user_credits(total_credits);

-- 积分交易类型枚举
CREATE TYPE credit_transaction_type AS ENUM (
  'subscription_recharge',  -- 订阅充值
  'purchase',              -- 购买积分包
  'gift',                  -- 管理员赠送
  'adjustment',            -- 管理员调整
  'deduction',             -- 管理员扣除
  'consumption',           -- 消费（处理文件）
  'refund',                -- 退款
  'activity_reward',       -- 活动奖励
  'expiration'             -- 订阅积分过期（当月清零）
);

-- 积分来源枚举
CREATE TYPE credit_source AS ENUM (
  'subscription',  -- 订阅积分
  'purchased',     -- 购买积分
  'gifted'         -- 赠送积分
);

-- 积分交易记录表
CREATE TABLE credit_transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  
  -- 交易类型和金额
  transaction_type credit_transaction_type NOT NULL,
  amount INTEGER NOT NULL,  -- 正数表示增加，负数表示减少
  credit_source credit_source,  -- 积分来源（仅用于增加类交易）
  
  -- 交易前后余额
  balance_before INTEGER NOT NULL,
  balance_after INTEGER NOT NULL,
  
  -- 关联信息
  related_subscription_id TEXT REFERENCES subscriptions(id),  -- 关联订阅
  related_order_id TEXT REFERENCES orders(id),  -- 关联订单（购买积分包）
  related_document_id UUID,  -- 关联文档（消费时，引用 documents 表）
  
  -- 管理员操作信息
  admin_user_id UUID REFERENCES profiles(id),  -- 操作的管理员
  admin_note TEXT,  -- 管理员备注
  
  -- 元数据
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  metadata JSONB DEFAULT '{}'::jsonb  -- 扩展信息
);

CREATE INDEX idx_credit_transactions_user_id ON credit_transactions(user_id);
CREATE INDEX idx_credit_transactions_type ON credit_transactions(transaction_type);
CREATE INDEX idx_credit_transactions_created_at ON credit_transactions(created_at DESC);
CREATE INDEX idx_credit_transactions_subscription ON credit_transactions(related_subscription_id);
CREATE INDEX idx_credit_transactions_order ON credit_transactions(related_order_id);

-- 积分包产品表
CREATE TABLE credit_packages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  
  -- 产品信息
  name TEXT NOT NULL,  -- 积分包名称（如"小包"）
  credits_amount INTEGER NOT NULL,  -- 积分数量
  price_cny DECIMAL(10, 2) NOT NULL,  -- 价格（人民币）
  price_usd DECIMAL(10, 2),  -- 价格（美元，可选）
  
  -- 多支付平台价格ID
  stripe_price_id TEXT UNIQUE,
  paddle_price_id TEXT UNIQUE,
  zpay_product_id TEXT UNIQUE,
  
  -- 状态
  is_active BOOLEAN NOT NULL DEFAULT true,
  display_order INTEGER NOT NULL DEFAULT 0,  -- 显示顺序
  
  -- 元数据
  description TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_credit_packages_active ON credit_packages(is_active, display_order);

-- ==================== 兑换码系统表 ====================

-- 兑换码类型枚举
CREATE TYPE promo_code_type AS ENUM (
  'credits',      -- 积分兑换码
  'subscription', -- 订阅兑换码
  'discount'      -- 折扣码
);

-- 兑换码状态枚举
CREATE TYPE promo_code_status AS ENUM (
  'active',       -- 激活
  'expired',      -- 已过期
  'exhausted',    -- 已用完
  'disabled'      -- 已禁用
);

-- 兑换码表
CREATE TABLE promo_codes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  
  -- 兑换码信息
  code TEXT NOT NULL UNIQUE,  -- 兑换码（如：A3B7-C9D2-E5F8）
  type promo_code_type NOT NULL,  -- 兑换码类型
  status promo_code_status NOT NULL DEFAULT 'active',  -- 状态
  
  -- 兑换内容（根据类型不同）
  credits_amount INTEGER,  -- 积分数量（积分兑换码）
  subscription_product_name TEXT,  -- 订阅产品名称（订阅兑换码）
  subscription_months INTEGER,  -- 订阅时长（月数）
  paddle_promotion_code_id TEXT,   -- Paddle折扣码ID（折扣码）
  zpay_promotion_code_id TEXT,     -- zpay折扣码ID（折扣码）
  stripe_promotion_code_id TEXT,   -- Stripe折扣码ID（折扣码，保留）
  
  -- 使用限制
  max_uses INTEGER,  -- 最大使用次数（null表示无限制）
  max_uses_per_user INTEGER DEFAULT 1,  -- 每个用户最大使用次数
  used_count INTEGER NOT NULL DEFAULT 0,  -- 已使用次数
  
  -- 有效期
  valid_from TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),  -- 生效时间
  valid_until TIMESTAMP WITH TIME ZONE,  -- 过期时间（null表示永不过期）
  
  -- 用户限制
  allowed_user_ids UUID[],  -- 允许使用的用户ID列表（null表示所有用户）
  allowed_email_domains TEXT[],  -- 允许的邮箱域名（如：['@company.com']）
  
  -- 元数据
  name TEXT,  -- 兑换码名称（用于管理）
  description TEXT,  -- 描述
  created_by UUID REFERENCES profiles(id),  -- 创建者（管理员）
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  
  -- 元数据扩展
  metadata JSONB DEFAULT '{}'::jsonb
);

CREATE INDEX idx_promo_codes_code ON promo_codes(code);
CREATE INDEX idx_promo_codes_status ON promo_codes(status);
CREATE INDEX idx_promo_codes_type ON promo_codes(type);
CREATE INDEX idx_promo_codes_valid_until ON promo_codes(valid_until);

-- 兑换码使用记录表
CREATE TABLE promo_code_redemptions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  promo_code_id UUID REFERENCES promo_codes(id) ON DELETE CASCADE NOT NULL,
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  
  -- 兑换结果
  redeemed_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  credits_added INTEGER,  -- 添加的积分（积分兑换码）
  subscription_id TEXT REFERENCES subscriptions(id),  -- 创建的订阅ID（订阅兑换码）
  
  -- 元数据
  ip_address TEXT,
  user_agent TEXT,
  metadata JSONB DEFAULT '{}'::jsonb,
  
  UNIQUE(promo_code_id, user_id)  -- 每个用户每个兑换码只能使用一次（除非max_uses_per_user > 1）
);

CREATE INDEX idx_promo_code_redemptions_code ON promo_code_redemptions(promo_code_id);
CREATE INDEX idx_promo_code_redemptions_user ON promo_code_redemptions(user_id);
CREATE INDEX idx_promo_code_redemptions_redeemed_at ON promo_code_redemptions(redeemed_at DESC);

-- ==================== RLS 策略 ====================

-- 订单表 RLS
ALTER TABLE orders ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can view own orders" ON orders FOR SELECT USING (auth.uid() = user_id);

-- 用户积分表 RLS
ALTER TABLE user_credits ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can view own credits" ON user_credits FOR SELECT USING (auth.uid() = user_id);

-- 积分交易记录表 RLS
ALTER TABLE credit_transactions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can view own transactions" ON credit_transactions FOR SELECT USING (auth.uid() = user_id);

-- 积分包产品表 RLS（公开可读）
ALTER TABLE credit_packages ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone can view active credit packages" ON credit_packages FOR SELECT USING (is_active = true);

-- 兑换码表 RLS（公开可读，但只能查看激活状态的）
ALTER TABLE promo_codes ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone can view active promo codes" ON promo_codes FOR SELECT USING (status = 'active');

-- 兑换码使用记录表 RLS
ALTER TABLE promo_code_redemptions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can view own redemptions" ON promo_code_redemptions FOR SELECT USING (auth.uid() = user_id);

-- ==================== 触发器 ====================

-- 自动更新 updated_at 字段
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_orders_updated_at BEFORE UPDATE ON orders
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_user_credits_updated_at BEFORE UPDATE ON user_credits
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_credit_packages_updated_at BEFORE UPDATE ON credit_packages
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_promo_codes_updated_at BEFORE UPDATE ON promo_codes
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- 自动创建用户积分记录
CREATE OR REPLACE FUNCTION create_user_credits_on_profile_creation()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO user_credits (user_id)
  VALUES (NEW.id)
  ON CONFLICT (user_id) DO NOTHING;
  RETURN NEW;
END;
$$ language 'plpgsql' SECURITY DEFINER;

CREATE TRIGGER on_profile_created_create_credits
  AFTER INSERT ON profiles
  FOR EACH ROW
  EXECUTE FUNCTION create_user_credits_on_profile_creation();


