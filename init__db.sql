-- Навыки
INSERT INTO skills (name) VALUES 
('React'),
('Node.js'),
('Python'),
('TypeScript'),
('PostgreSQL'),
('MongoDB'),
('Docker'),
('AWS'),
('Figma'),
('UI/UX'),
('Machine Learning'),
('Blockchain'),
('Java'),
('Go'),
('Rust'),
('Kubernetes')
ON CONFLICT (name) DO NOTHING;

-- Тестовые хакатоны
INSERT INTO hackathons (name, description, start_date, end_date, registration_deadline, status, max_team_size) VALUES
('ITAM Winter Hackathon 2025', 'Зимний хакатон ITAM для разработчиков и дизайнеров', '2025-12-15 10:00:00', '2025-12-17 18:00:00', '2025-12-10 23:59:59', 'upcoming', 5),
('Web3 Innovation Challenge', 'Хакатон по Web3 технологиям и блокчейну', '2025-12-07 09:00:00', '2025-12-09 20:00:00', '2025-12-01 23:59:59', 'active', 4),
('AI & ML Spring Hackathon', 'Хакатон по искусственному интеллекту и машинному обучению', '2026-03-20 10:00:00', '2026-03-22 18:00:00', '2026-03-15 23:59:59', 'upcoming', 6)
ON CONFLICT DO NOTHING;

-- Администратор (для входа в админку)
-- Telegram ID: 999999999
-- Пароль для входа: admin123
-- Email: admin@itam.ru

INSERT INTO users (
  telegram_id, username, first_name, last_name, bio, role, experience, avatar_url, is_admin
) VALUES (
  999999999, 'admin', 'Администратор', '', 'Главный администратор платформы', 'Администратор', '5+ лет', 
  'https://ui-avatars.com/api/?name=Администратор&background=6366f1&color=fff', true
)
ON CONFLICT (telegram_id) DO NOTHING;