-- Keep existing suppliers and subdepartments active on migration.
ALTER TABLE company ADD COLUMN status CHAR(1) NOT NULL DEFAULT 'Y';
ALTER TABLE sub_dept ADD COLUMN status CHAR(1) NOT NULL DEFAULT 'Y';
