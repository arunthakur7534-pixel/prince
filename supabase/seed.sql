-- =============================================================================
-- RBSS Power Gym — Default Seed Data
-- Run AFTER supabase/schema.sql inside Supabase SQL Editor
-- =============================================================================

insert into public.membership_plans (slug, name, duration_days, price_inr, description, features, is_popular, is_active)
values
  (
    'monthly',
    'Monthly',
    30,
    1200,
    'Flexible month-to-month access to strength, cardio, and locker facilities.',
    array['Full Gym Floor Access', 'Cardio & Free Weights Zone', 'QR Check-In Pass', 'General Floor Guidance'],
    false,
    true
  ),
  (
    '3-months',
    '3 Months',
    90,
    3200,
    'Build consistent momentum over a full quarter with savings and baseline assessments.',
    array['Full Gym Floor Access', 'Quarterly Body Assessment', 'Starter Workout Plan', 'QR Check-In Pass'],
    false,
    true
  ),
  (
    '6-months',
    '6 Months',
    180,
    5800,
    'Best value transformation block with customized workout and nutrition guidance.',
    array['Full Gym Floor Access', 'Custom Workout & Diet Plan', 'Assigned Trainer Check-ins', 'Priority Support'],
    true,
    true
  ),
  (
    'yearly-premium',
    'Yearly Premium',
    365,
    10500,
    'Year-round athletic membership with maximum savings and dedicated coaching.',
    array['Full 365-Day Access', 'Dedicated Trainer Oversight', 'Monthly Progress Reviews', 'Custom Workout & Diet Plans', 'Priority Freeze Window'],
    false,
    true
  )
on conflict (slug) do nothing;

insert into public.gym_settings (
  id, gym_name, tagline, upi_id, upi_payee_name, owner_name,
  owner_mobile, whatsapp_number, support_email, gym_address,
  google_maps_url, opening_hours, expiry_reminder_days
)
values (
  1,
  'RBSS Power Gym',
  'Strength · Discipline · Power',
  'rbsspowergym@upi',
  'RBSS Power Gym',
  'RBSS Owner',
  '+91 88776 99451',
  '918877699451',
  'rbsspowergym@gmail.com',
  'Main Road, Near City Square, Jamshedpur, Jharkhand 831001',
  'https://maps.google.com/?q=RBSS+Power+Gym',
  '5:30 AM – 10:00 PM (Mon–Sat) · 6:30 AM – 12:00 PM (Sun)',
  7
)
on conflict (id) do nothing;
