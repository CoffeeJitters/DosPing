-- =============================================================================
-- DosPing Scheduling MVP - Database Schema
-- =============================================================================
-- This schema creates all necessary tables for the appointment scheduling system
-- with proper RLS policies for multi-tenant isolation.
-- =============================================================================

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- =============================================================================
-- TABLES
-- =============================================================================

-- Businesses table
-- Stores business configuration and settings
CREATE TABLE businesses (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  business_name TEXT NOT NULL,
  timezone TEXT NOT NULL DEFAULT 'America/New_York',
  default_language TEXT NOT NULL DEFAULT 'en' CHECK (default_language IN ('en', 'es')),
  enabled_languages TEXT[] NOT NULL DEFAULT ARRAY['en', 'es'],
  reminder_offsets INTEGER[] NOT NULL DEFAULT ARRAY[24, 2], -- hours before appointment
  -- Subscription fields
  trial_started_at TIMESTAMPTZ,
  trial_ends_at TIMESTAMPTZ,
  subscription_status TEXT NOT NULL DEFAULT 'trial' CHECK (subscription_status IN ('trial', 'active', 'past_due', 'canceled', 'incomplete')),
  stripe_customer_id TEXT,
  stripe_subscription_id TEXT,
  subscription_current_period_end TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(user_id)
);

-- Services table
-- Stores service offerings for each business
CREATE TABLE services (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  business_id UUID NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  duration_minutes INTEGER NOT NULL CHECK (duration_minutes >= 15 AND duration_minutes <= 480),
  active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Availability rules table
-- Defines weekly availability schedule
CREATE TABLE availability_rules (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  business_id UUID NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
  day_of_week INTEGER NOT NULL CHECK (day_of_week >= 0 AND day_of_week <= 6), -- 0 = Sunday
  start_time TIME NOT NULL,
  end_time TIME NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CHECK (start_time < end_time)
);

-- Appointments table
-- Stores all bookings
CREATE TABLE appointments (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  business_id UUID NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
  service_id UUID NOT NULL REFERENCES services(id) ON DELETE RESTRICT,
  customer_name TEXT NOT NULL,
  customer_phone TEXT NOT NULL,
  customer_email TEXT,
  preferred_language TEXT NOT NULL DEFAULT 'en' CHECK (preferred_language IN ('en', 'es')),
  scheduled_at TIMESTAMPTZ NOT NULL,
  duration_minutes INTEGER NOT NULL,
  status TEXT NOT NULL DEFAULT 'confirmed' CHECK (status IN ('confirmed', 'cancelled', 'completed')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Message templates table
-- Stores customizable message templates per business
CREATE TABLE message_templates (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  business_id UUID NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
  message_type TEXT NOT NULL, -- Allows custom message types beyond confirmation/reminder
  language TEXT NOT NULL CHECK (language IN ('en', 'es')),
  template TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(business_id, message_type, language)
);

-- Message jobs table
-- Queue for scheduled messages
CREATE TABLE message_jobs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  appointment_id UUID NOT NULL REFERENCES appointments(id) ON DELETE CASCADE,
  message_type TEXT NOT NULL CHECK (message_type IN ('confirmation', 'reminder')),
  send_at TIMESTAMPTZ NOT NULL,
  status TEXT NOT NULL DEFAULT 'queued' CHECK (status IN ('queued', 'sent', 'failed')),
  attempts INTEGER NOT NULL DEFAULT 0,
  last_error TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Message logs table
-- Audit log for all sent messages
CREATE TABLE message_logs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  message_job_id UUID REFERENCES message_jobs(id) ON DELETE SET NULL,
  appointment_id UUID NOT NULL REFERENCES appointments(id) ON DELETE CASCADE,
  message_type TEXT NOT NULL CHECK (message_type IN ('confirmation', 'reminder')),
  phone_number TEXT NOT NULL,
  message_body TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('sent', 'failed')),
  twilio_sid TEXT,
  error_message TEXT,
  sent_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Subscriptions table
-- Tracks subscription history and events
CREATE TABLE subscriptions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  business_id UUID NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
  stripe_subscription_id TEXT NOT NULL UNIQUE,
  stripe_customer_id TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('active', 'canceled', 'incomplete', 'incomplete_expired', 'past_due', 'trialing', 'unpaid')),
  current_period_start TIMESTAMPTZ NOT NULL,
  current_period_end TIMESTAMPTZ NOT NULL,
  cancel_at_period_end BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- =============================================================================
-- INDEXES
-- =============================================================================

-- Business lookups
CREATE INDEX idx_businesses_user_id ON businesses(user_id);

-- Service lookups
CREATE INDEX idx_services_business_id ON services(business_id);
CREATE INDEX idx_services_active ON services(business_id, active);

-- Availability lookups
CREATE INDEX idx_availability_rules_business_id ON availability_rules(business_id);
CREATE INDEX idx_availability_rules_day ON availability_rules(business_id, day_of_week);

-- Appointment lookups
CREATE INDEX idx_appointments_business_id ON appointments(business_id);
CREATE INDEX idx_appointments_scheduled_at ON appointments(business_id, scheduled_at);
CREATE INDEX idx_appointments_status ON appointments(business_id, status);

-- Message job lookups (critical for dispatcher)
CREATE INDEX idx_message_jobs_dispatch ON message_jobs(status, send_at) WHERE status = 'queued';
CREATE INDEX idx_message_jobs_appointment ON message_jobs(appointment_id);

-- Message log lookups
CREATE INDEX idx_message_logs_appointment ON message_logs(appointment_id);
CREATE INDEX idx_message_logs_sent_at ON message_logs(sent_at);

-- Subscription lookups
CREATE INDEX idx_subscriptions_business_id ON subscriptions(business_id);
CREATE INDEX idx_subscriptions_stripe_subscription_id ON subscriptions(stripe_subscription_id);
CREATE INDEX idx_subscriptions_status ON subscriptions(status);
CREATE INDEX idx_businesses_stripe_customer_id ON businesses(stripe_customer_id);
CREATE INDEX idx_businesses_subscription_status ON businesses(subscription_status);

-- =============================================================================
-- ROW LEVEL SECURITY POLICIES
-- =============================================================================

-- Enable RLS on all tables
ALTER TABLE businesses ENABLE ROW LEVEL SECURITY;
ALTER TABLE services ENABLE ROW LEVEL SECURITY;
ALTER TABLE availability_rules ENABLE ROW LEVEL SECURITY;
ALTER TABLE appointments ENABLE ROW LEVEL SECURITY;
ALTER TABLE message_templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE message_jobs ENABLE ROW LEVEL SECURITY;
ALTER TABLE message_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE subscriptions ENABLE ROW LEVEL SECURITY;

-- Businesses: Users can only access their own business
CREATE POLICY "Users can view own business"
  ON businesses FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own business"
  ON businesses FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own business"
  ON businesses FOR UPDATE
  USING (auth.uid() = user_id);

-- Services: Users can manage services for their business
CREATE POLICY "Users can view own services"
  ON services FOR SELECT
  USING (business_id IN (SELECT id FROM businesses WHERE user_id = auth.uid()));

CREATE POLICY "Users can insert own services"
  ON services FOR INSERT
  WITH CHECK (business_id IN (SELECT id FROM businesses WHERE user_id = auth.uid()));

CREATE POLICY "Users can update own services"
  ON services FOR UPDATE
  USING (business_id IN (SELECT id FROM businesses WHERE user_id = auth.uid()));

CREATE POLICY "Users can delete own services"
  ON services FOR DELETE
  USING (business_id IN (SELECT id FROM businesses WHERE user_id = auth.uid()));

-- Public access to active services (for booking page)
CREATE POLICY "Public can view active services"
  ON services FOR SELECT
  USING (active = true);

-- Availability rules: Users can manage their availability
CREATE POLICY "Users can view own availability"
  ON availability_rules FOR SELECT
  USING (business_id IN (SELECT id FROM businesses WHERE user_id = auth.uid()));

CREATE POLICY "Users can insert own availability"
  ON availability_rules FOR INSERT
  WITH CHECK (business_id IN (SELECT id FROM businesses WHERE user_id = auth.uid()));

CREATE POLICY "Users can update own availability"
  ON availability_rules FOR UPDATE
  USING (business_id IN (SELECT id FROM businesses WHERE user_id = auth.uid()));

CREATE POLICY "Users can delete own availability"
  ON availability_rules FOR DELETE
  USING (business_id IN (SELECT id FROM businesses WHERE user_id = auth.uid()));

-- Public access to availability (for booking page)
CREATE POLICY "Public can view availability"
  ON availability_rules FOR SELECT
  USING (true);

-- Appointments: Business owners can view all, public can create
CREATE POLICY "Users can view own appointments"
  ON appointments FOR SELECT
  USING (business_id IN (SELECT id FROM businesses WHERE user_id = auth.uid()));

CREATE POLICY "Users can update own appointments"
  ON appointments FOR UPDATE
  USING (business_id IN (SELECT id FROM businesses WHERE user_id = auth.uid()));

CREATE POLICY "Users can delete own appointments"
  ON appointments FOR DELETE
  USING (business_id IN (SELECT id FROM businesses WHERE user_id = auth.uid()));

CREATE POLICY "Public can create appointments"
  ON appointments FOR INSERT
  WITH CHECK (true);

-- Message templates: Users can manage their templates
CREATE POLICY "Users can view own templates"
  ON message_templates FOR SELECT
  USING (business_id IN (SELECT id FROM businesses WHERE user_id = auth.uid()));

CREATE POLICY "Users can insert own templates"
  ON message_templates FOR INSERT
  WITH CHECK (business_id IN (SELECT id FROM businesses WHERE user_id = auth.uid()));

CREATE POLICY "Users can update own templates"
  ON message_templates FOR UPDATE
  USING (business_id IN (SELECT id FROM businesses WHERE user_id = auth.uid()));

-- Message jobs: Users can view, system can manage (service role)
CREATE POLICY "Users can view own message jobs"
  ON message_jobs FOR SELECT
  USING (
    appointment_id IN (
      SELECT id FROM appointments 
      WHERE business_id IN (SELECT id FROM businesses WHERE user_id = auth.uid())
    )
  );

-- Message logs: Users can view their message logs
CREATE POLICY "Users can view own message logs"
  ON message_logs FOR SELECT
  USING (
    appointment_id IN (
      SELECT id FROM appointments 
      WHERE business_id IN (SELECT id FROM businesses WHERE user_id = auth.uid())
    )
  );

-- Subscriptions: Users can view their own subscriptions
CREATE POLICY "Users can view own subscriptions"
  ON subscriptions FOR SELECT
  USING (business_id IN (SELECT id FROM businesses WHERE user_id = auth.uid()));

-- Subscriptions: System can insert/update via webhooks (service role)
-- Note: In production, webhooks should use service role, not user role
CREATE POLICY "Users can insert own subscriptions"
  ON subscriptions FOR INSERT
  WITH CHECK (business_id IN (SELECT id FROM businesses WHERE user_id = auth.uid()));

CREATE POLICY "Users can update own subscriptions"
  ON subscriptions FOR UPDATE
  USING (business_id IN (SELECT id FROM businesses WHERE user_id = auth.uid()));

-- =============================================================================
-- FUNCTIONS
-- =============================================================================

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ language 'plpgsql';

-- Apply updated_at triggers
CREATE TRIGGER update_businesses_updated_at
  BEFORE UPDATE ON businesses
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_services_updated_at
  BEFORE UPDATE ON services
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_appointments_updated_at
  BEFORE UPDATE ON appointments
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_message_templates_updated_at
  BEFORE UPDATE ON message_templates
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_message_jobs_updated_at
  BEFORE UPDATE ON message_jobs
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_subscriptions_updated_at
  BEFORE UPDATE ON subscriptions
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- =============================================================================
-- SEED FUNCTION FOR DEFAULT TEMPLATES
-- =============================================================================

-- Function to create default templates for a new business
CREATE OR REPLACE FUNCTION create_default_templates(p_business_id UUID)
RETURNS VOID AS $$
BEGIN
  -- English confirmation
  INSERT INTO message_templates (business_id, message_type, language, template)
  VALUES (p_business_id, 'confirmation', 'en', 
    'Hi {customer_name}, your appointment with {business_name} is confirmed for {date} at {time}. Reply STOP to opt out.');
  
  -- Spanish confirmation
  INSERT INTO message_templates (business_id, message_type, language, template)
  VALUES (p_business_id, 'confirmation', 'es', 
    'Hola {customer_name}, su cita con {business_name} está confirmada para el {date} a las {time}. Responda STOP para dejar de recibir mensajes.');
  
  -- English reminder
  INSERT INTO message_templates (business_id, message_type, language, template)
  VALUES (p_business_id, 'reminder', 'en', 
    'Reminder: you have an appointment with {business_name} on {date} at {time}. See you soon.');
  
  -- Spanish reminder
  INSERT INTO message_templates (business_id, message_type, language, template)
  VALUES (p_business_id, 'reminder', 'es', 
    'Recordatorio: tiene una cita con {business_name} el {date} a las {time}. Nos vemos pronto.');
END;
$$ LANGUAGE plpgsql;

-- Function to create default availability for a new business (Mon-Fri 9am-5pm)
CREATE OR REPLACE FUNCTION create_default_availability(p_business_id UUID)
RETURNS VOID AS $$
BEGIN
  -- Monday through Friday
  INSERT INTO availability_rules (business_id, day_of_week, start_time, end_time)
  VALUES 
    (p_business_id, 1, '09:00', '17:00'),
    (p_business_id, 2, '09:00', '17:00'),
    (p_business_id, 3, '09:00', '17:00'),
    (p_business_id, 4, '09:00', '17:00'),
    (p_business_id, 5, '09:00', '17:00');
END;
$$ LANGUAGE plpgsql;

-- Trigger to automatically create templates and availability for new businesses
CREATE OR REPLACE FUNCTION on_business_created()
RETURNS TRIGGER AS $$
BEGIN
  PERFORM create_default_templates(NEW.id);
  PERFORM create_default_availability(NEW.id);
  
  -- Set trial period (30 days from creation)
  UPDATE businesses
  SET 
    trial_started_at = NEW.created_at,
    trial_ends_at = NEW.created_at + INTERVAL '30 days',
    subscription_status = 'trial'
  WHERE id = NEW.id;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_business_created
  AFTER INSERT ON businesses
  FOR EACH ROW
  EXECUTE FUNCTION on_business_created();

-- =============================================================================
-- VIEWS FOR CONVENIENCE
-- =============================================================================

-- View for upcoming appointments with service details
CREATE VIEW upcoming_appointments AS
SELECT 
  a.*,
  s.name as service_name,
  b.business_name,
  b.timezone
FROM appointments a
JOIN services s ON a.service_id = s.id
JOIN businesses b ON a.business_id = b.id
WHERE a.scheduled_at > NOW()
  AND a.status = 'confirmed'
ORDER BY a.scheduled_at;

-- View for message job queue with appointment details
CREATE VIEW message_queue AS
SELECT 
  mj.*,
  a.customer_name,
  a.customer_phone,
  a.preferred_language,
  a.scheduled_at,
  b.id as business_id,
  b.business_name,
  b.timezone
FROM message_jobs mj
JOIN appointments a ON mj.appointment_id = a.id
JOIN businesses b ON a.business_id = b.id
WHERE mj.status = 'queued'
ORDER BY mj.send_at;

