-- Apply after migrations 001 and 003 with stock writes paused.
SET @stock_receiving_previous_sql_mode = @@SESSION.sql_mode;
SET SESSION sql_mode = TRIM(BOTH ',' FROM REPLACE(
  REPLACE(CONCAT(',', @@SESSION.sql_mode, ','), ',NO_ZERO_DATE,', ','),
  ',NO_ZERO_IN_DATE,', ','
));

ALTER TABLE ins_item ENGINE = InnoDB,
  MODIFY COLUMN ins_staff VARCHAR(15) DEFAULT NULL,
  ADD COLUMN receipt_request_id CHAR(36) CHARACTER SET ascii COLLATE ascii_bin DEFAULT NULL,
  ADD UNIQUE INDEX stock_receipt_request (receipt_request_id);
ALTER TABLE company ENGINE = InnoDB;

SET SESSION sql_mode = @stock_receiving_previous_sql_mode;
