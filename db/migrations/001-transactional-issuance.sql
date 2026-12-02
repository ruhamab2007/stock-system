-- Run once against the stock schema during a maintenance window, with stock
-- writes paused and a verified backup. MySQL commits each ALTER independently.
-- Preserve zero dates already stored by the legacy PHP application.
SET @stock_issuance_previous_sql_mode = @@SESSION.sql_mode;
SET SESSION sql_mode = TRIM(BOTH ',' FROM REPLACE(
  REPLACE(CONCAT(',', @@SESSION.sql_mode, ','), ',NO_ZERO_DATE,', ','),
  ',NO_ZERO_IN_DATE,', ','
));

ALTER TABLE beg_pasadu ENGINE = InnoDB;
ALTER TABLE item ENGINE = InnoDB;
ALTER TABLE stock_res ENGINE = InnoDB,
  ADD INDEX issuance_requisition_lines (beg_id, Id_stockRes);
ALTER TABLE stock_ins ENGINE = InnoDB,
  ADD INDEX issuance_fifo_lots (item_id, ins_date, Id_stockInc);
ALTER TABLE stock_dec ENGINE = InnoDB,
  ADD INDEX issuance_requisition_history (beg_id);

SET SESSION sql_mode = @stock_issuance_previous_sql_mode;
