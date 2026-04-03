-- 制作登记原料批次初始化脚本（兼容重复执行）
-- 1) 修正 batch.quantity / remaining_quantity 为 DECIMAL(12,3)
-- 2) 自动补齐 remaining_quantity 字段
-- 3) 写入一批可直接用于制作登记的原料批次（支持 g/kg）

SET NAMES utf8mb4;

CREATE DATABASE IF NOT EXISTS `campus_food`
  DEFAULT CHARACTER SET utf8mb4
  COLLATE utf8mb4_general_ci;

USE `campus_food`;

START TRANSACTION;

-- 如果 batch 表不存在则创建
SELECT COUNT(*) INTO @has_batch
FROM information_schema.tables
WHERE table_schema = DATABASE() AND table_name = 'batch';

SET @sql_create_batch = IF(
  @has_batch = 0,
  'CREATE TABLE `batch` (
      `id` bigint NOT NULL AUTO_INCREMENT,
      `batch_no` varchar(50) NOT NULL COMMENT ''batch number'',
      `name` varchar(100) NOT NULL COMMENT ''batch name'',
      `supplier` varchar(100) DEFAULT NULL COMMENT ''supplier'',
      `production_date` date DEFAULT NULL COMMENT ''production date'',
      `expiry_date` date DEFAULT NULL COMMENT ''expiry date'',
      `quantity` decimal(12,3) DEFAULT NULL COMMENT ''quantity'',
      `remaining_quantity` decimal(12,3) DEFAULT NULL COMMENT ''remaining quantity'',
      `unit` varchar(20) DEFAULT NULL COMMENT ''unit'',
      `status` tinyint NOT NULL DEFAULT ''1'' COMMENT ''1 enabled 0 disabled'',
      `create_time` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
      `update_time` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      `supplier_contact` varchar(100) DEFAULT NULL COMMENT ''supplier contact'',
      `qualification_files` varchar(2000) DEFAULT NULL COMMENT ''qualification files'',
      `inspection_result` varchar(255) DEFAULT NULL COMMENT ''inspection result'',
      PRIMARY KEY (`id`),
      UNIQUE KEY `batch_no` (`batch_no`)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin COMMENT=''raw material batches''',
  'SELECT 1'
);
PREPARE stmt_create_batch FROM @sql_create_batch;
EXECUTE stmt_create_batch;
DEALLOCATE PREPARE stmt_create_batch;

-- 如果 remaining_quantity 不存在则补充
SELECT COUNT(*) INTO @has_remaining
FROM information_schema.columns
WHERE table_schema = DATABASE() AND table_name = 'batch' AND column_name = 'remaining_quantity';

SET @sql_add_remaining = IF(
  @has_remaining = 0,
  'ALTER TABLE `batch` ADD COLUMN `remaining_quantity` DECIMAL(12,3) DEFAULT NULL COMMENT ''remaining quantity'' AFTER `quantity`',
  'SELECT 1'
);
PREPARE stmt_add_remaining FROM @sql_add_remaining;
EXECUTE stmt_add_remaining;
DEALLOCATE PREPARE stmt_add_remaining;

-- 刷新列存在状态（兼容首次补列场景）
SELECT COUNT(*) INTO @has_remaining
FROM information_schema.columns
WHERE table_schema = DATABASE() AND table_name = 'batch' AND column_name = 'remaining_quantity';

-- 统一数量字段精度（存在才改）
SELECT COUNT(*) INTO @has_quantity
FROM information_schema.columns
WHERE table_schema = DATABASE() AND table_name = 'batch' AND column_name = 'quantity';

SET @sql_mod_quantity = IF(
  @has_quantity > 0,
  'ALTER TABLE `batch` MODIFY COLUMN `quantity` DECIMAL(12,3) DEFAULT NULL COMMENT ''quantity''',
  'SELECT 1'
);
PREPARE stmt_mod_quantity FROM @sql_mod_quantity;
EXECUTE stmt_mod_quantity;
DEALLOCATE PREPARE stmt_mod_quantity;

SET @sql_mod_remaining = IF(
  @has_remaining > 0,
  'ALTER TABLE `batch` MODIFY COLUMN `remaining_quantity` DECIMAL(12,3) DEFAULT NULL COMMENT ''remaining quantity''',
  'SELECT 1'
);
PREPARE stmt_mod_remaining FROM @sql_mod_remaining;
EXECUTE stmt_mod_remaining;
DEALLOCATE PREPARE stmt_mod_remaining;

-- 给历史数据补齐剩余量
SET @sql_fill_remaining = IF(
  @has_quantity > 0 AND @has_remaining > 0,
  'UPDATE `batch` SET `remaining_quantity` = `quantity` WHERE `remaining_quantity` IS NULL',
  'SELECT 1'
);
PREPARE stmt_fill_remaining FROM @sql_fill_remaining;
EXECUTE stmt_fill_remaining;
DEALLOCATE PREPARE stmt_fill_remaining;

-- 写入批次数据（存在同 batch_no 时跳过）
INSERT INTO `batch`
(`batch_no`, `name`, `supplier`, `production_date`, `expiry_date`, `quantity`, `remaining_quantity`, `unit`, `status`, `supplier_contact`, `qualification_files`, `inspection_result`)
VALUES
('RM-JR-20260401-001', '鸡肉',   '校园冷链供应商A', '2026-04-01', '2026-04-08', 60.000,   60.000,   'kg', 1, '13800010001', NULL, '合格'),
('RM-HS-20260401-001', '花生',   '校园干货供应商A', '2026-04-01', '2026-06-30', 5000.000, 5000.000, 'g',  1, '13800010002', NULL, '合格'),
('RM-HG-20260402-001', '黄瓜',   '校农产品基地',   '2026-04-02', '2026-04-07', 45.000,   45.000,   'kg', 1, '13800010003', NULL, '合格'),
('RM-LR-20260402-001', '里脊肉', '校园冷链供应商B', '2026-04-02', '2026-04-09', 35.000,   35.000,   'kg', 1, '13800010004', NULL, '合格'),
('RM-JD-20260402-001', '鸡蛋',   '禽蛋合作社',     '2026-04-02', '2026-04-20', 8000.000, 8000.000, 'g',  1, '13800010005', NULL, '合格'),
('RM-XHS-20260402-001','西红柿', '校农产品基地',   '2026-04-02', '2026-04-08', 50.000,   50.000,   'kg', 1, '13800010003', NULL, '合格'),
('RM-DF-20260401-001', '豆腐',   '豆制品配送中心', '2026-04-01', '2026-04-06', 30.000,   30.000,   'kg', 1, '13800010006', NULL, '合格'),
('RM-TD-20260401-001', '土豆',   '校农产品基地',   '2026-04-01', '2026-05-01', 100.000,  100.000,  'kg', 1, '13800010003', NULL, '合格'),
('RM-QJ-20260401-001', '青椒',   '校农产品基地',   '2026-04-01', '2026-04-10', 40.000,   40.000,   'kg', 1, '13800010003', NULL, '合格'),
('RM-RM-20260401-001', '肉末',   '校园冷链供应商C', '2026-04-01', '2026-04-07', 20.000,   20.000,   'kg', 1, '13800010007', NULL, '合格'),
('RM-DBJ-20260330-001','豆瓣酱', '调味品供应商A',   '2026-03-30', '2026-12-30', 3000.000, 3000.000, 'g',  1, '13800010008', NULL, '合格'),
('RM-SYY-20260330-001','食用油', '粮油供应商A',     '2026-03-30', '2026-10-30', 120.000,  120.000,  'kg', 1, '13800010009', NULL, '合格'),
('RM-YM-20260330-001', '玉米粒', '速冻食品供应商A', '2026-03-30', '2026-09-30', 2000.000, 2000.000, 'g',  1, '13800010010', NULL, '合格'),
('RM-HCT-20260330-001','火腿肠', '冷鲜食品供应商A', '2026-03-30', '2026-05-30', 3000.000, 3000.000, 'g',  1, '13800010011', NULL, '合格'),
('RM-PG-20260401-001', '排骨',   '校园冷链供应商A', '2026-04-01', '2026-04-08', 25.000,   25.000,   'kg', 1, '13800010001', NULL, '合格')
ON DUPLICATE KEY UPDATE
  `batch_no` = VALUES(`batch_no`);

COMMIT;

-- 校验：仅查看可用于制作登记的批次（未过期 + 有余量）
SELECT
  `id`, `batch_no`, `name`, `quantity`, `remaining_quantity`, `unit`, `expiry_date`, `status`
FROM `batch`
WHERE `status` = 1
  AND (`expiry_date` IS NULL OR `expiry_date` >= CURDATE())
  AND IFNULL(`remaining_quantity`, 0) > 0
ORDER BY `expiry_date` ASC, `id` DESC;
