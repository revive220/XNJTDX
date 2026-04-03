-- 根据 dish_bom_item 自动扩充原料批次（每种 BOM 原料生成 3 个批次）
-- 适用：campus_food

SET NAMES utf8mb4;

CREATE DATABASE IF NOT EXISTS `campus_food`
  DEFAULT CHARACTER SET utf8mb4
  COLLATE utf8mb4_general_ci;

USE `campus_food`;

START TRANSACTION;

-- 保障批次数量字段精度与剩余字段可用
ALTER TABLE `batch` MODIFY COLUMN `quantity` DECIMAL(12,3) DEFAULT NULL COMMENT 'quantity';
ALTER TABLE `batch` MODIFY COLUMN `remaining_quantity` DECIMAL(12,3) DEFAULT NULL COMMENT 'remaining quantity';
UPDATE `batch` SET `remaining_quantity` = `quantity` WHERE `remaining_quantity` IS NULL;

DROP TEMPORARY TABLE IF EXISTS `tmp_bom_ingredient`;
CREATE TEMPORARY TABLE `tmp_bom_ingredient` AS
SELECT DISTINCT
  TRIM(`ingredient_name`) AS `ingredient_name`,
  CASE
    WHEN LOWER(TRIM(`unit`)) IN ('g', 'gram', '克') THEN 'g'
    WHEN LOWER(TRIM(`unit`)) IN ('kg', 'kgs', 'kilogram', '公斤', '千克') THEN 'kg'
    ELSE 'kg'
  END AS `base_unit`
FROM `dish_bom_item`
WHERE `ingredient_name` IS NOT NULL
  AND TRIM(`ingredient_name`) <> '';

-- 每个原料扩充 3 个批次，重复执行会按 batch_no 去重
INSERT INTO `batch`
(`batch_no`, `name`, `supplier`, `production_date`, `expiry_date`, `quantity`, `remaining_quantity`, `unit`, `status`)
SELECT
  x.batch_no,
  x.ingredient_name,
  x.supplier,
  x.production_date,
  x.expiry_date,
  x.quantity,
  x.quantity AS remaining_quantity,
  x.base_unit AS unit,
  1 AS status
FROM (
  SELECT
    CONCAT(
      'RM-',
      UPPER(SUBSTRING(MD5(CONCAT(t.ingredient_name, '-', s.seq, '-', DATE_FORMAT(CURDATE(), '%Y%m%d'))), 1, 8)),
      '-',
      DATE_FORMAT(CURDATE(), '%Y%m%d'),
      '-',
      LPAD(s.seq, 3, '0')
    ) AS batch_no,
    t.ingredient_name,
    CONCAT('BOM自动补货供应商', s.seq) AS supplier,
    DATE_SUB(CURDATE(), INTERVAL (s.seq - 1) DAY) AS production_date,
    CASE
      WHEN t.base_unit = 'g' THEN DATE_ADD(CURDATE(), INTERVAL 180 DAY)
      ELSE DATE_ADD(CURDATE(), INTERVAL (7 + (s.seq - 1) * 2) DAY)
    END AS expiry_date,
    CASE
      WHEN t.base_unit = 'g' THEN
        CASE s.seq
          WHEN 1 THEN 9000.000
          WHEN 2 THEN 6000.000
          ELSE 4000.000
        END
      ELSE
        CASE s.seq
          WHEN 1 THEN 60.000
          WHEN 2 THEN 40.000
          ELSE 25.000
        END
    END AS quantity,
    t.base_unit
  FROM `tmp_bom_ingredient` t
  JOIN (
    SELECT 1 AS seq
    UNION ALL SELECT 2
    UNION ALL SELECT 3
  ) s ON 1 = 1
) x
LEFT JOIN `batch` b ON b.batch_no = x.batch_no
WHERE b.id IS NULL;

COMMIT;

-- 校验：查看本次脚本生成的可用批次
SELECT
  id,
  batch_no,
  name,
  quantity,
  remaining_quantity,
  unit,
  expiry_date,
  status
FROM `batch`
WHERE `status` = 1
  AND `batch_no` LIKE CONCAT('RM-%-', DATE_FORMAT(CURDATE(), '%Y%m%d'), '-%')
ORDER BY name ASC, batch_no ASC;
