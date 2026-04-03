USE `campus_food`;

-- 修复留样登记报错: Data too long for column 'batch_no'
-- 将 sample_record.batch_no 从旧长度扩容到 2000
ALTER TABLE `sample_record`
  MODIFY COLUMN `batch_no` VARCHAR(2000) NULL COMMENT 'raw material batch numbers';

-- 可选检查
SELECT COLUMN_NAME, DATA_TYPE, CHARACTER_MAXIMUM_LENGTH
FROM information_schema.COLUMNS
WHERE TABLE_SCHEMA = DATABASE()
  AND TABLE_NAME = 'sample_record'
  AND COLUMN_NAME = 'batch_no';

