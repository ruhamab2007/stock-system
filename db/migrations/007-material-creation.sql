-- Apply after migration 004. Existing item IDs are retained.
ALTER TABLE item
  MODIFY COLUMN item_id INT NOT NULL AUTO_INCREMENT,
  ADD COLUMN create_request_id CHAR(32) CHARACTER SET ascii COLLATE ascii_bin DEFAULT NULL,
  ADD UNIQUE INDEX item_create_request (create_request_id);
