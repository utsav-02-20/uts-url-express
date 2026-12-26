-- Temporary seeded user for Phase 1 before authentication is added in Phase 2.
INSERT IGNORE INTO users (id, email, password_hash)
VALUES (1, 'dev@example.com', 'TEMP_PHASE1_NOT_A_REAL_HASH');
