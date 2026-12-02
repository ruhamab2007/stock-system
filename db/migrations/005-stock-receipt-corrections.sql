-- Apply after migrations 001 and 004.
CREATE TABLE stock_receipt_correction (
  correction_id BIGINT NOT NULL AUTO_INCREMENT,
  lot_id INT NOT NULL,
  staff_id VARCHAR(15) NOT NULL,
  reason VARCHAR(250) NOT NULL,
  old_quantity DOUBLE NOT NULL,
  new_quantity DOUBLE NOT NULL,
  old_price DOUBLE NOT NULL,
  new_price DOUBLE NOT NULL,
  corrected_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (correction_id),
  INDEX stock_receipt_correction_lot (lot_id, correction_id)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4;
