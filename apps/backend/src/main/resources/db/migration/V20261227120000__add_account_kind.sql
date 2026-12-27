ALTER TABLE users ADD COLUMN kind VARCHAR(16) NOT NULL DEFAULT 'REGISTERED';
ALTER TABLE users ADD COLUMN demo_group UUID;

ALTER TABLE users ADD CONSTRAINT users_kind_chk CHECK (kind IN ('REGISTERED', 'DEMO', 'SHOWCASE'));
ALTER TABLE users ADD CONSTRAINT users_demo_group_chk CHECK ((kind = 'DEMO') = (demo_group IS NOT NULL));
ALTER TABLE users ADD CONSTRAINT users_demo_group_type_key UNIQUE (demo_group, type);

CREATE INDEX idx_users_kind_created_at ON users(kind, created_at);
