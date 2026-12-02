-- Existing categories remain active until a warehouse administrator disables them.
ALTER TABLE item_type ADD COLUMN status CHAR(1) NOT NULL DEFAULT 'Y';
