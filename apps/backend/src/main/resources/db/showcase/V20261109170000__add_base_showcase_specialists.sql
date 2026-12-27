WITH added AS (
  INSERT INTO users (id, first_name, last_name, email, type)
  SELECT id, first_name, last_name, email, 'SPECIALIST'
  FROM (VALUES
  ('22222222-2222-2222-2222-222222222222'::uuid, 'Anna', 'Weber', 'anna@citeria.test'),
  ('33333333-3333-3333-3333-333333333333'::uuid, 'Boris', 'Lang', 'boris@citeria.test')
  ) AS people(id, first_name, last_name, email)
  ON CONFLICT DO NOTHING
  RETURNING id
), added_offerings AS (
  INSERT INTO offerings (id, specialist_id, name, description, duration_minutes, price_amount, currency)
  SELECT items.id, items.specialist_id, items.name, items.description, items.duration_minutes, items.price_amount, 'EUR'
  FROM (VALUES
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa1'::uuid, '22222222-2222-2222-2222-222222222222'::uuid, 'Consultation', 'Initial consultation', 60, 60.00),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa2'::uuid, '22222222-2222-2222-2222-222222222222'::uuid, 'Deep Session', 'Extended planning session', 90, 90.00),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb1'::uuid, '33333333-3333-3333-3333-333333333333'::uuid, 'Coaching', 'One-on-one coaching', 30, 40.00)
  ) AS items(id, specialist_id, name, description, duration_minutes, price_amount)
  JOIN added ON added.id = items.specialist_id
)
INSERT INTO working_hours (specialist_id, day_of_week, start_time, end_time)
SELECT hours.specialist_id, hours.day_of_week, hours.start_time, hours.end_time
FROM (VALUES
  ('22222222-2222-2222-2222-222222222222'::uuid, 'MONDAY', '09:00'::time, '17:00'::time),
  ('22222222-2222-2222-2222-222222222222'::uuid, 'TUESDAY', '09:00'::time, '17:00'::time),
  ('22222222-2222-2222-2222-222222222222'::uuid, 'WEDNESDAY', '09:00'::time, '17:00'::time),
  ('22222222-2222-2222-2222-222222222222'::uuid, 'THURSDAY', '09:00'::time, '17:00'::time),
  ('22222222-2222-2222-2222-222222222222'::uuid, 'FRIDAY', '09:00'::time, '17:00'::time),
  ('33333333-3333-3333-3333-333333333333'::uuid, 'MONDAY', '10:00'::time, '14:00'::time),
  ('33333333-3333-3333-3333-333333333333'::uuid, 'WEDNESDAY', '10:00'::time, '14:00'::time),
  ('33333333-3333-3333-3333-333333333333'::uuid, 'FRIDAY', '10:00'::time, '14:00'::time)
) AS hours(specialist_id, day_of_week, start_time, end_time)
JOIN added ON added.id = hours.specialist_id;
