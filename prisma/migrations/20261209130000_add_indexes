CREATE UNIQUE INDEX uq_session_active_computer ON gaming_session (computer_id) WHERE ended_at IS NULL;
CREATE UNIQUE INDEX uq_session_active_client ON gaming_session (client_id) WHERE ended_at IS NULL;
CREATE INDEX idx_session_client ON gaming_session (client_id);
CREATE INDEX idx_session_started_at ON gaming_session (started_at);
CREATE INDEX idx_product_category ON product (category);
CREATE INDEX idx_client_active ON client (last_name) WHERE deleted_at IS NULL;