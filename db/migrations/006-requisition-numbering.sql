-- Apply after migration 001. Keep dates already stored by the legacy app.
SET @stock_request_previous_sql_mode = @@SESSION.sql_mode;
SET SESSION sql_mode = TRIM(BOTH ',' FROM REPLACE(
  REPLACE(CONCAT(',', @@SESSION.sql_mode, ','), ',NO_ZERO_DATE,', ','),
  ',NO_ZERO_IN_DATE,', ','
));
ALTER TABLE beg_pasadu ADD COLUMN request_revision INT UNSIGNED NOT NULL DEFAULT 0;
ALTER TABLE sub_dept ENGINE = InnoDB;
CREATE TABLE requisition_number (
  fiscal_year CHAR(2) NOT NULL,
  last_number BIGINT UNSIGNED NOT NULL DEFAULT 0,
  PRIMARY KEY (fiscal_year)
) ENGINE = InnoDB DEFAULT CHARSET = ascii;
SET SESSION sql_mode = @stock_request_previous_sql_mode;
