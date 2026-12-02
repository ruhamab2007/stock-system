-- Existing material category IDs are retained.
ALTER TABLE item_type
  MODIFY COLUMN type_id INT NOT NULL AUTO_INCREMENT,
  ADD COLUMN create_request_id CHAR(32) CHARACTER SET ascii COLLATE ascii_bin DEFAULT NULL,
  ADD UNIQUE INDEX item_type_create_request (create_request_id);
