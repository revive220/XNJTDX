-- Campus food traceability and safety monitoring database bootstrap
-- This script recreates the business tables in campus_food and loads clean baseline seed data.

SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS = 0;

CREATE DATABASE IF NOT EXISTS `campus_food`
  DEFAULT CHARACTER SET utf8mb4
  COLLATE utf8mb4_general_ci;

USE `campus_food`;

DROP TABLE IF EXISTS `sample_destroy`;
DROP TABLE IF EXISTS `feedback`;
DROP TABLE IF EXISTS `canteen_rating`;
DROP TABLE IF EXISTS `system_alert`;
DROP TABLE IF EXISTS `operation_log`;
DROP TABLE IF EXISTS `sample_record`;
DROP TABLE IF EXISTS `dish_bom_item`;
DROP TABLE IF EXISTS `dish_bom`;
DROP TABLE IF EXISTS `dish_production_ingredient`;
DROP TABLE IF EXISTS `dish_production_record`;
DROP TABLE IF EXISTS `batch`;
DROP TABLE IF EXISTS `article`;
DROP TABLE IF EXISTS `sample_rule`;
DROP TABLE IF EXISTS `dish`;
DROP TABLE IF EXISTS `meal_time`;
DROP TABLE IF EXISTS `canteen_window`;
DROP TABLE IF EXISTS `sys_user`;

CREATE TABLE `sys_user` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `username` varchar(50) COLLATE utf8mb4_bin NOT NULL COMMENT 'username',
  `password` varchar(100) COLLATE utf8mb4_bin NOT NULL COMMENT 'bcrypt password',
  `real_name` varchar(50) COLLATE utf8mb4_bin DEFAULT NULL COMMENT 'display name',
  `phone` varchar(20) COLLATE utf8mb4_bin DEFAULT NULL COMMENT 'phone number',
  `role` enum('ADMIN','STAFF','DINER') COLLATE utf8mb4_bin NOT NULL DEFAULT 'DINER' COMMENT 'user role',
  `avatar` varchar(255) COLLATE utf8mb4_bin DEFAULT NULL COMMENT 'avatar url',
  `status` tinyint NOT NULL DEFAULT '1' COMMENT '1 enabled 0 disabled',
  `create_time` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `update_time` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `username` (`username`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin COMMENT='system users';

CREATE TABLE `canteen_window` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `name` varchar(100) COLLATE utf8mb4_bin NOT NULL COMMENT 'window name',
  `canteen_name` varchar(100) COLLATE utf8mb4_bin NOT NULL COMMENT 'canteen name',
  `location` varchar(255) COLLATE utf8mb4_bin DEFAULT NULL COMMENT 'location text',
  `longitude` decimal(10,7) DEFAULT NULL COMMENT 'longitude',
  `latitude` decimal(10,7) DEFAULT NULL COMMENT 'latitude',
  `status` tinyint NOT NULL DEFAULT '1',
  `create_time` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `update_time` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin COMMENT='canteen windows';

CREATE TABLE `meal_time` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `name` varchar(50) COLLATE utf8mb4_bin NOT NULL COMMENT 'meal time name',
  `start_time` time NOT NULL COMMENT 'start time',
  `end_time` time NOT NULL COMMENT 'end time',
  `status` tinyint NOT NULL DEFAULT '1',
  `create_time` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin COMMENT='meal time config';

CREATE TABLE `dish` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `name` varchar(100) COLLATE utf8mb4_bin NOT NULL COMMENT 'dish name',
  `category` varchar(50) COLLATE utf8mb4_bin DEFAULT NULL COMMENT 'dish category',
  `window_id` bigint DEFAULT NULL COMMENT 'window id',
  `price` decimal(8,2) DEFAULT NULL COMMENT 'price',
  `description` varchar(500) COLLATE utf8mb4_bin DEFAULT NULL COMMENT 'description',
  `image_url` varchar(255) COLLATE utf8mb4_bin DEFAULT NULL COMMENT 'image url',
  `status` tinyint NOT NULL DEFAULT '1',
  `create_time` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `update_time` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `window_id` (`window_id`),
  CONSTRAINT `dish_ibfk_1` FOREIGN KEY (`window_id`) REFERENCES `canteen_window` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin COMMENT='dishes';

CREATE TABLE `sample_rule` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `rule_name` varchar(100) COLLATE utf8mb4_bin NOT NULL COMMENT 'rule name',
  `keep_hours` int NOT NULL DEFAULT '48' COMMENT 'sample keep hours',
  `min_weight` decimal(8,2) NOT NULL DEFAULT '125.00' COMMENT 'minimum weight gram',
  `temperature_min` decimal(5,2) DEFAULT '0.00' COMMENT 'minimum temperature celsius',
  `temperature_max` decimal(5,2) DEFAULT '8.00' COMMENT 'maximum temperature celsius',
  `fence_radius` int DEFAULT '200' COMMENT 'lbs fence radius meter',
  `is_default` tinyint NOT NULL DEFAULT '0' COMMENT 'default rule flag',
  `status` tinyint NOT NULL DEFAULT '1',
  `create_time` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `update_time` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin COMMENT='sample rules';

CREATE TABLE `batch` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `batch_no` varchar(50) COLLATE utf8mb4_bin NOT NULL COMMENT 'batch number',
  `name` varchar(100) COLLATE utf8mb4_bin NOT NULL COMMENT 'batch name',
  `supplier` varchar(100) COLLATE utf8mb4_bin DEFAULT NULL COMMENT 'supplier',
  `production_date` date DEFAULT NULL COMMENT 'production date',
  `expiry_date` date DEFAULT NULL COMMENT 'expiry date',
  `quantity` decimal(12,3) DEFAULT NULL COMMENT 'quantity',
  `remaining_quantity` decimal(12,3) DEFAULT NULL COMMENT 'remaining quantity',
  `unit` varchar(20) COLLATE utf8mb4_bin DEFAULT NULL COMMENT 'unit',
  `status` tinyint NOT NULL DEFAULT '1' COMMENT '1 enabled 0 disabled',
  `create_time` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `update_time` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `supplier_contact` varchar(100) COLLATE utf8mb4_bin DEFAULT NULL COMMENT 'supplier contact',
  `qualification_files` varchar(2000) COLLATE utf8mb4_bin DEFAULT NULL COMMENT 'qualification files',
  `inspection_result` varchar(255) COLLATE utf8mb4_bin DEFAULT NULL COMMENT 'inspection result',
  PRIMARY KEY (`id`),
  UNIQUE KEY `batch_no` (`batch_no`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin COMMENT='raw material batches';

CREATE TABLE `dish_production_record` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `production_no` varchar(50) COLLATE utf8mb4_bin NOT NULL COMMENT 'production record number',
  `dish_id` bigint NOT NULL COMMENT 'dish id',
  `dish_name` varchar(100) COLLATE utf8mb4_bin NOT NULL COMMENT 'dish name snapshot',
  `meal_time_id` bigint DEFAULT NULL COMMENT 'meal time id',
  `meal_time_name` varchar(50) COLLATE utf8mb4_bin DEFAULT NULL COMMENT 'meal time snapshot',
  `window_id` bigint NOT NULL COMMENT 'window id',
  `window_name` varchar(100) COLLATE utf8mb4_bin DEFAULT NULL COMMENT 'window name snapshot',
  `producer_id` bigint DEFAULT NULL COMMENT 'producer id',
  `producer_name` varchar(50) COLLATE utf8mb4_bin NOT NULL COMMENT 'producer name',
  `finished_batch_no` varchar(50) COLLATE utf8mb4_bin NOT NULL COMMENT 'finished batch number',
  `finished_quantity` decimal(10,2) DEFAULT NULL COMMENT 'finished quantity',
  `unit` varchar(20) COLLATE utf8mb4_bin DEFAULT NULL COMMENT 'unit',
  `production_time` datetime NOT NULL COMMENT 'production time',
  `note` varchar(500) COLLATE utf8mb4_bin DEFAULT NULL COMMENT 'note',
  `image_urls` varchar(2000) COLLATE utf8mb4_bin DEFAULT NULL COMMENT 'production image urls',
  `create_time` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `update_time` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `production_no` (`production_no`),
  UNIQUE KEY `finished_batch_no` (`finished_batch_no`),
  KEY `idx_production_finished_batch_no` (`finished_batch_no`),
  KEY `idx_production_dish_window` (`dish_id`,`window_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin COMMENT='dish production records';

CREATE TABLE `dish_production_ingredient` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `production_record_id` bigint NOT NULL COMMENT 'production record id',
  `batch_id` bigint DEFAULT NULL COMMENT 'raw material batch id',
  `batch_no` varchar(50) COLLATE utf8mb4_bin NOT NULL COMMENT 'raw material batch number',
  `ingredient_name` varchar(100) COLLATE utf8mb4_bin NOT NULL COMMENT 'ingredient name',
  `quantity` decimal(10,2) DEFAULT NULL COMMENT 'quantity used',
  `unit` varchar(20) COLLATE utf8mb4_bin DEFAULT NULL COMMENT 'unit',
  `note` varchar(255) COLLATE utf8mb4_bin DEFAULT NULL COMMENT 'note',
  `create_time` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_production_ingredient_record_id` (`production_record_id`),
  KEY `idx_production_ingredient_batch_no` (`batch_no`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin COMMENT='production ingredient details';

CREATE TABLE `dish_bom` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `bom_no` varchar(50) COLLATE utf8mb4_bin NOT NULL COMMENT 'bom number',
  `bom_name` varchar(100) COLLATE utf8mb4_bin NOT NULL COMMENT 'bom name',
  `dish_id` bigint NOT NULL COMMENT 'dish id',
  `dish_name` varchar(100) COLLATE utf8mb4_bin DEFAULT NULL COMMENT 'dish name snapshot',
  `version_no` int NOT NULL DEFAULT '1' COMMENT 'version number',
  `is_default` tinyint NOT NULL DEFAULT '0' COMMENT 'default bom for dish',
  `status` tinyint NOT NULL DEFAULT '1' COMMENT '1 enabled 0 disabled',
  `remark` varchar(500) COLLATE utf8mb4_bin DEFAULT NULL COMMENT 'remark',
  `create_time` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `update_time` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_dish_bom_no` (`bom_no`),
  KEY `idx_dish_bom_dish_status` (`dish_id`,`status`),
  CONSTRAINT `dish_bom_ibfk_1` FOREIGN KEY (`dish_id`) REFERENCES `dish` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin COMMENT='dish standard bom header';

CREATE TABLE `dish_bom_item` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `bom_id` bigint NOT NULL COMMENT 'bom id',
  `ingredient_name` varchar(100) COLLATE utf8mb4_bin NOT NULL COMMENT 'ingredient name',
  `quantity` decimal(10,2) NOT NULL COMMENT 'standard quantity',
  `unit` varchar(20) COLLATE utf8mb4_bin NOT NULL COMMENT 'unit',
  `loss_rate` decimal(5,2) DEFAULT '0.00' COMMENT 'loss rate percent',
  `sort_order` int NOT NULL DEFAULT '0' COMMENT 'display order',
  `note` varchar(255) COLLATE utf8mb4_bin DEFAULT NULL COMMENT 'note',
  `create_time` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `update_time` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_dish_bom_item` (`bom_id`,`ingredient_name`),
  KEY `idx_dish_bom_item_bom_id` (`bom_id`),
  CONSTRAINT `dish_bom_item_ibfk_1` FOREIGN KEY (`bom_id`) REFERENCES `dish_bom` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin COMMENT='dish standard bom ingredient details';

CREATE TABLE `sample_record` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `sample_no` varchar(50) COLLATE utf8mb4_bin NOT NULL COMMENT 'sample number',
  `dish_id` bigint NOT NULL COMMENT 'dish id',
  `dish_name` varchar(100) COLLATE utf8mb4_bin NOT NULL COMMENT 'dish name snapshot',
  `window_id` bigint DEFAULT NULL COMMENT 'window id',
  `window_name` varchar(100) COLLATE utf8mb4_bin DEFAULT NULL COMMENT 'window name snapshot',
  `meal_time_id` bigint DEFAULT NULL COMMENT 'meal time id',
  `meal_time_name` varchar(50) COLLATE utf8mb4_bin DEFAULT NULL COMMENT 'meal time snapshot',
  `batch_no` varchar(2000) COLLATE utf8mb4_bin DEFAULT NULL COMMENT 'raw material batch numbers',
  `sample_date` datetime NOT NULL COMMENT 'sample time',
  `weight` decimal(8,2) DEFAULT NULL COMMENT 'sample weight gram',
  `temperature` decimal(5,2) DEFAULT NULL COMMENT 'storage temperature celsius',
  `image_url` varchar(255) COLLATE utf8mb4_bin DEFAULT NULL COMMENT 'sample image url',
  `qr_code` text COLLATE utf8mb4_bin COMMENT 'qr code payload',
  `staff_id` bigint NOT NULL COMMENT 'staff id',
  `staff_name` varchar(50) COLLATE utf8mb4_bin DEFAULT NULL COMMENT 'staff name snapshot',
  `longitude` decimal(10,7) DEFAULT NULL COMMENT 'longitude at register time',
  `latitude` decimal(10,7) DEFAULT NULL COMMENT 'latitude at register time',
  `location_valid` tinyint DEFAULT '1' COMMENT 'lbs validation flag',
  `rule_id` bigint DEFAULT NULL COMMENT 'sample rule id',
  `expire_time` datetime DEFAULT NULL COMMENT 'expire time',
  `status` enum('NORMAL','EXPIRED','DESTROYED','ABNORMAL') COLLATE utf8mb4_bin NOT NULL DEFAULT 'NORMAL' COMMENT 'sample status',
  `remark` varchar(500) COLLATE utf8mb4_bin DEFAULT NULL COMMENT 'remark',
  `create_time` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `update_time` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `production_record_id` bigint DEFAULT NULL COMMENT 'production record id',
  `finished_batch_no` varchar(50) COLLATE utf8mb4_bin DEFAULT NULL COMMENT 'finished batch number',
  PRIMARY KEY (`id`),
  UNIQUE KEY `sample_no` (`sample_no`),
  UNIQUE KEY `uk_sample_record_production_record_id` (`production_record_id`),
  KEY `dish_id` (`dish_id`),
  KEY `window_id` (`window_id`),
  KEY `meal_time_id` (`meal_time_id`),
  KEY `staff_id` (`staff_id`),
  KEY `rule_id` (`rule_id`),
  KEY `idx_sample_record_finished_batch_no` (`finished_batch_no`),
  CONSTRAINT `sample_record_ibfk_1` FOREIGN KEY (`dish_id`) REFERENCES `dish` (`id`),
  CONSTRAINT `sample_record_ibfk_2` FOREIGN KEY (`window_id`) REFERENCES `canteen_window` (`id`),
  CONSTRAINT `sample_record_ibfk_3` FOREIGN KEY (`meal_time_id`) REFERENCES `meal_time` (`id`),
  CONSTRAINT `sample_record_ibfk_4` FOREIGN KEY (`staff_id`) REFERENCES `sys_user` (`id`),
  CONSTRAINT `sample_record_ibfk_5` FOREIGN KEY (`rule_id`) REFERENCES `sample_rule` (`id`),
  CONSTRAINT `sample_record_ibfk_6` FOREIGN KEY (`production_record_id`) REFERENCES `dish_production_record` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin COMMENT='sample records';

CREATE TABLE `sample_destroy` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `sample_id` bigint NOT NULL COMMENT 'sample record id',
  `destroy_time` datetime NOT NULL COMMENT 'destroy time',
  `destroy_image` varchar(255) COLLATE utf8mb4_bin DEFAULT NULL COMMENT 'destroy image url',
  `operator_id` bigint NOT NULL COMMENT 'operator id',
  `operator_name` varchar(50) COLLATE utf8mb4_bin DEFAULT NULL COMMENT 'operator name',
  `remark` varchar(500) COLLATE utf8mb4_bin DEFAULT NULL COMMENT 'remark',
  `create_time` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `sample_id` (`sample_id`),
  KEY `operator_id` (`operator_id`),
  CONSTRAINT `sample_destroy_ibfk_1` FOREIGN KEY (`sample_id`) REFERENCES `sample_record` (`id`),
  CONSTRAINT `sample_destroy_ibfk_2` FOREIGN KEY (`operator_id`) REFERENCES `sys_user` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin COMMENT='sample destroy records';

CREATE TABLE `feedback` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `user_id` bigint NOT NULL COMMENT 'feedback user id',
  `user_name` varchar(50) COLLATE utf8mb4_bin DEFAULT NULL COMMENT 'feedback user name',
  `window_id` bigint DEFAULT NULL COMMENT 'window id',
  `dish_id` bigint DEFAULT NULL COMMENT 'dish id',
  `sample_id` bigint DEFAULT NULL COMMENT 'sample id',
  `type` enum('COMPLAINT','SUGGESTION','PRAISE') COLLATE utf8mb4_bin NOT NULL DEFAULT 'COMPLAINT' COMMENT 'feedback type',
  `content` text COLLATE utf8mb4_bin NOT NULL COMMENT 'feedback content',
  `image_urls` varchar(1000) COLLATE utf8mb4_bin DEFAULT NULL COMMENT 'comma separated image urls',
  `longitude` decimal(10,7) DEFAULT NULL COMMENT 'feedback longitude',
  `latitude` decimal(10,7) DEFAULT NULL COMMENT 'feedback latitude',
  `status` enum('PENDING','PROCESSING','RESOLVED','REJECTED') COLLATE utf8mb4_bin NOT NULL DEFAULT 'PENDING' COMMENT 'processing status',
  `reply` text COLLATE utf8mb4_bin COMMENT 'reply content',
  `handler_id` bigint DEFAULT NULL COMMENT 'handler id',
  `handle_time` datetime DEFAULT NULL COMMENT 'handle time',
  `create_time` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `update_time` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `window_name` varchar(100) COLLATE utf8mb4_bin DEFAULT NULL COMMENT 'window name snapshot',
  `dish_name` varchar(100) COLLATE utf8mb4_bin DEFAULT NULL COMMENT 'dish name snapshot',
  PRIMARY KEY (`id`),
  KEY `user_id` (`user_id`),
  KEY `window_id` (`window_id`),
  KEY `dish_id` (`dish_id`),
  KEY `idx_feedback_sample_id` (`sample_id`),
  CONSTRAINT `feedback_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `sys_user` (`id`),
  CONSTRAINT `feedback_ibfk_2` FOREIGN KEY (`window_id`) REFERENCES `canteen_window` (`id`),
  CONSTRAINT `feedback_ibfk_3` FOREIGN KEY (`dish_id`) REFERENCES `dish` (`id`),
  CONSTRAINT `feedback_ibfk_4` FOREIGN KEY (`sample_id`) REFERENCES `sample_record` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin COMMENT='user feedback';

CREATE TABLE `operation_log` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `user_id` bigint DEFAULT NULL COMMENT 'operator id',
  `username` varchar(50) COLLATE utf8mb4_bin DEFAULT NULL COMMENT 'operator username',
  `module` varchar(50) COLLATE utf8mb4_bin DEFAULT NULL COMMENT 'module',
  `action` varchar(100) COLLATE utf8mb4_bin DEFAULT NULL COMMENT 'action description',
  `method` varchar(200) COLLATE utf8mb4_bin DEFAULT NULL COMMENT 'request method',
  `params` text COLLATE utf8mb4_bin COMMENT 'request params',
  `ip` varchar(50) COLLATE utf8mb4_bin DEFAULT NULL COMMENT 'request ip',
  `create_time` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin COMMENT='operation logs';

CREATE TABLE `article` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `title` varchar(200) COLLATE utf8mb4_bin NOT NULL COMMENT 'title',
  `content` text COLLATE utf8mb4_bin COMMENT 'content',
  `type` enum('NEWS','KNOWLEDGE','NOTICE') COLLATE utf8mb4_bin NOT NULL DEFAULT 'KNOWLEDGE' COMMENT 'article type',
  `cover_image` varchar(255) COLLATE utf8mb4_bin DEFAULT NULL COMMENT 'cover image url',
  `author` varchar(50) COLLATE utf8mb4_bin DEFAULT NULL COMMENT 'author',
  `view_count` int DEFAULT '0' COMMENT 'view count',
  `status` tinyint NOT NULL DEFAULT '1' COMMENT '1 published 0 draft',
  `create_time` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `update_time` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin COMMENT='articles';

CREATE TABLE `canteen_rating` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `user_id` bigint NOT NULL COMMENT 'rating user id',
  `user_name` varchar(50) COLLATE utf8mb4_bin DEFAULT NULL COMMENT 'rating user name',
  `canteen_name` varchar(100) COLLATE utf8mb4_bin NOT NULL COMMENT 'canteen name',
  `score` int NOT NULL COMMENT 'score 1 to 5',
  `content` varchar(500) COLLATE utf8mb4_bin DEFAULT NULL COMMENT 'rating content',
  `create_time` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `update_time` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_canteen_rating_user` (`user_id`,`canteen_name`),
  KEY `idx_canteen_rating_canteen` (`canteen_name`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin COMMENT='canteen ratings';

CREATE TABLE `system_alert` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `alert_type` varchar(50) COLLATE utf8mb4_bin NOT NULL COMMENT 'alert type',
  `alert_level` varchar(20) COLLATE utf8mb4_bin NOT NULL DEFAULT 'WARNING' COMMENT 'alert level',
  `dedupe_key` varchar(120) COLLATE utf8mb4_bin NOT NULL COMMENT 'dedupe key',
  `title` varchar(200) COLLATE utf8mb4_bin NOT NULL COMMENT 'alert title',
  `content` varchar(1000) COLLATE utf8mb4_bin DEFAULT NULL COMMENT 'alert content',
  `related_type` varchar(50) COLLATE utf8mb4_bin DEFAULT NULL COMMENT 'related object type',
  `related_id` bigint DEFAULT NULL COMMENT 'related object id',
  `related_no` varchar(100) COLLATE utf8mb4_bin DEFAULT NULL COMMENT 'related object number',
  `status` varchar(20) COLLATE utf8mb4_bin NOT NULL DEFAULT 'PENDING' COMMENT 'processing status',
  `trigger_count` int NOT NULL DEFAULT '1' COMMENT 'trigger count',
  `first_trigger_time` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `last_trigger_time` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `create_time` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `update_time` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_system_alert_dedupe` (`dedupe_key`),
  KEY `idx_system_alert_type_status` (`alert_type`,`status`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin COMMENT='system alerts';

INSERT INTO `sys_user` (`id`, `username`, `password`, `real_name`, `phone`, `role`, `avatar`, `status`) VALUES
(1, 'admin', '$2a$10$6pl7vbu6k9R0lGL9cN8IOOBYzpXDhuqsM8sV9vUhv/AhoV4TqVAVO', CONVERT(0xE7B3BBE7BB9FE7AEA1E79086E59198 USING utf8mb4), '13800000001', 'ADMIN', NULL, 1),
(2, 'staff01', '$2a$10$6pl7vbu6k9R0lGL9cN8IOOBYzpXDhuqsM8sV9vUhv/AhoV4TqVAVO', CONVERT(0xE5BCA0E4B889 USING utf8mb4), '13800000002', 'STAFF', NULL, 1),
(3, 'diner01', '$2a$10$6pl7vbu6k9R0lGL9cN8IOOBYzpXDhuqsM8sV9vUhv/AhoV4TqVAVO', CONVERT(0xE69D8EE59B9B USING utf8mb4), '13800000003', 'DINER', NULL, 1);

INSERT INTO `canteen_window` (`id`, `name`, `canteen_name`, `location`, `longitude`, `latitude`, `status`) VALUES
(1, CONVERT(0xE4B880E58FB7E7AA97E58FA3 USING utf8mb4), CONVERT(0xE7ACACE4B880E9A39FE5A082 USING utf8mb4), CONVERT(0xE4B880E6A5BCE4B89CE4BEA7 USING utf8mb4), 116.3975000, 39.9089000, 1),
(2, CONVERT(0xE4BA8CE58FB7E7AA97E58FA3 USING utf8mb4), CONVERT(0xE7ACACE4B880E9A39FE5A082 USING utf8mb4), CONVERT(0xE4B880E6A5BCE8A5BFE4BEA7 USING utf8mb4), 116.3976000, 39.9090000, 1),
(3, CONVERT(0xE4B889E58FB7E7AA97E58FA3 USING utf8mb4), CONVERT(0xE7ACACE4BA8CE9A39FE5A082 USING utf8mb4), CONVERT(0xE4BA8CE6A5BCE58C97E4BEA7 USING utf8mb4), 116.3980000, 39.9092000, 1);

INSERT INTO `meal_time` (`id`, `name`, `start_time`, `end_time`, `status`) VALUES
(1, CONVERT(0xE697A9E9A490 USING utf8mb4), '06:30:00', '09:00:00', 1),
(2, CONVERT(0xE58D88E9A490 USING utf8mb4), '11:00:00', '13:30:00', 1),
(3, CONVERT(0xE6999AE9A490 USING utf8mb4), '17:00:00', '19:30:00', 1);

INSERT INTO `dish` (`id`, `name`, `category`, `window_id`, `price`, `description`, `image_url`, `status`) VALUES
(1, CONVERT(0xE5AEABE4BF9DE9B8A1E4B881 USING utf8mb4), CONVERT(0xE88DA4 USING utf8mb4), 1, 12.00, CONVERT(0xE7BB8FE585B8E5B79DE591B3E5BFABE9A490E88F9CE59381 USING utf8mb4), NULL, 1),
(2, CONVERT(0xE9BABBE5A986E8B186E88590 USING utf8mb4), CONVERT(0xE7B4A0 USING utf8mb4), 1, 8.00, CONVERT(0xE9BABBE8BEA3E9B29CE9A699EFBC8CE98082E59088E5A4A7E4BC97E58FA3E591B3 USING utf8mb4), NULL, 1),
(3, CONVERT(0xE7BAA2E783A7E68E92E9AAA8 USING utf8mb4), CONVERT(0xE88DA4 USING utf8mb4), 2, 15.00, CONVERT(0xE985B1E9A699E6B593E98381E79A84E783ADE99480E88F9CE59381 USING utf8mb4), NULL, 1),
(4, CONVERT(0xE6B885E78292E697B6E894AC USING utf8mb4), CONVERT(0xE7B4A0 USING utf8mb4), 2, 6.00, CONVERT(0xE5BD93E697A5E696B0E9B29CE697B6E4BBA4E894ACE88F9C USING utf8mb4), NULL, 1),
(5, CONVERT(0xE795AAE88C84E89B8BE6B1A4 USING utf8mb4), CONVERT(0xE6B1A4 USING utf8mb4), 3, 3.00, CONVERT(0xE985B8E7949CE6B885E788BDE79A84E5AEB6E5B8B8E6B1A4E59381 USING utf8mb4), NULL, 1),
(6, CONVERT(0xE7B1B3E9A5AD USING utf8mb4), CONVERT(0xE4B8BBE9A39F USING utf8mb4), 1, 2.00, CONVERT(0xE5BD93E9A490E4B8BBE9A39F USING utf8mb4), NULL, 1);

INSERT INTO `sample_rule`
  (`id`, `rule_name`, `keep_hours`, `min_weight`, `temperature_min`, `temperature_max`, `fence_radius`, `is_default`, `status`)
VALUES
(1, CONVERT(0xE6A087E58786E79599E6A0B7E8A784E58899 USING utf8mb4), 48, 125.00, 0.00, 8.00, 200, 1, 1),
(2, CONVERT(0xE58AA0E5BCBAE79599E6A0B7E8A784E58899 USING utf8mb4), 72, 200.00, 0.00, 5.00, 150, 0, 1);

INSERT INTO `article` (`id`, `title`, `content`, `type`, `cover_image`, `author`, `view_count`, `status`) VALUES
(1, CONVERT(0xE9A39FE59381E79599E6A0B7E7AEA1E79086E588B6E5BAA6 USING utf8mb4), CONVERT(0xE6A0B9E68DAEE6A0A1E59BADE9A39FE5A082E9A39FE59381E5AE89E585A8E7AEA1E79086E8A681E6B182EFBC8CE6AF8FE9A490E6ACA1E6AF8FE4B8AAE59381E7A78DE5BA94E8A784E88C83E79599E6A0B7EFBC8CE5AE8CE695B4E8AEB0E5BD95E88F9CE59381E38081E7AA97E58FA3E38081E6938DE4BD9CE4BABAE59198E38081E689B9E6ACA1E38081E697B6E997B4E5928CE6B8A9E5BAA6E4BFA1E681AFEFBC8CE4BEBFE4BA8EE4BA8BE5908EE8BFBDE6BAAFE38082 USING utf8mb4), 'KNOWLEDGE', NULL, CONVERT(0xE9A39FE5AE89E58A9E USING utf8mb4), 0, 1),
(2, CONVERT(0xE9A39FE59381E5AE89E585A8E4BA94E8A681E782B9 USING utf8mb4), CONVERT(0xE4BF9DE68C81E6B885E6B481E38081E7949FE7869FE58886E5BC80E38081E783A7E7869FE785AEE9808FE38081E59CA8E5AE89E585A8E6B8A9E5BAA6E4B88BE4BF9DE5AD98E9A39FE789A9EFBC8CE5B9B6E4BDBFE794A8E5AE89E585A8E79A84E6B0B4E5928CE58E9FE69699EFBC8CE698AFE697A5E5B8B8E9A39FE59381E5AE89E585A8E7AEA1E79086E79A84E59FBAE69CACE8A681E6B182E38082 USING utf8mb4), 'KNOWLEDGE', NULL, CONVERT(0xE9A39FE5AE89E58A9E USING utf8mb4), 0, 1);

INSERT INTO `batch`
  (`id`, `batch_no`, `name`, `supplier`, `production_date`, `expiry_date`, `quantity`, `unit`, `status`, `supplier_contact`, `qualification_files`, `inspection_result`)
VALUES
(1, 'PC20260301001', CONVERT(0x33E69C88E5A4A7E7B1B3E689B9E6ACA1 USING utf8mb4), CONVERT(0xE6A0A1E59BADE7B2AEE6B2B9E4BE9BE5BA94E59586 USING utf8mb4), '2026-03-01', '2026-09-01', 500.00, 'kg', 1, '13800001001', NULL, CONVERT(0xE6A380E9AA8CE59088E6A0BC USING utf8mb4)),
(2, 'PC20260301002', CONVERT(0x33E69C88E894ACE88F9CE689B9E6ACA1 USING utf8mb4), CONVERT(0xE69CACE59CB0E894ACE88F9CE59088E4BD9CE7A4BE USING utf8mb4), '2026-03-01', '2026-03-08', 200.00, 'kg', 1, '13800001002', NULL, CONVERT(0xE6A380E9AA8CE59088E6A0BC USING utf8mb4));

SET FOREIGN_KEY_CHECKS = 1;


-- 数据库迁移脚本：添加剩余量字段和图片字段
-- 执行日期：2026-03-31
USE `campus_food`;
-- 1. 给batch表添加剩余量字段（已在建表语句内置，如需历史库迁移可手动执行）
-- ALTER TABLE `batch` ADD COLUMN `remaining_quantity` DECIMAL(12,3) DEFAULT NULL COMMENT '剩余量' AFTER `quantity`;

-- 2. 给dish_production_record表添加图片字段（已在建表语句内置，如需历史库迁移可手动执行）
-- ALTER TABLE `dish_production_record` ADD COLUMN `image_urls` VARCHAR(2000) DEFAULT NULL COMMENT '制作图片URL，逗号分隔' AFTER `note`;

-- 3. 初始化batch表的剩余量（首次执行时，剩余量等于总数量）
UPDATE `batch` SET `remaining_quantity` = `quantity` WHERE `remaining_quantity` IS NULL;


-- 数据库迁移脚本：给反馈表添加成品批次号字段
USE `campus_food`;

-- 给feedback表添加成品批次号字段
ALTER TABLE `feedback` ADD COLUMN `finished_batch_no` VARCHAR(50) DEFAULT NULL COMMENT '成品批次号' AFTER `dish_name`;

-- 添加索引以便查询
ALTER TABLE `feedback` ADD INDEX `idx_feedback_finished_batch_no` (`finished_batch_no`);


USE `campus_food`;
-- 食安公示表：营业资质、健康证、消毒记录、晨检记录、巡检结果、抽检结果
CREATE TABLE IF NOT EXISTS `safety_publicity` (
  `id` BIGINT NOT NULL AUTO_INCREMENT COMMENT '主键ID',
  `type` VARCHAR(20) NOT NULL COMMENT '类型：LICENSE(营业资质)、HEALTH_CERT(健康证)、DISINFECTION(消毒记录)、MORNING_CHECK(晨检记录)、INSPECTION(巡检结果)、SPOT_CHECK(抽检结果)',
  `title` VARCHAR(100) NOT NULL COMMENT '标题',
  `content` TEXT DEFAULT NULL COMMENT '内容描述',
  `file_urls` VARCHAR(2000) DEFAULT NULL COMMENT '附件URL列表，逗号分隔',
  `window_id` BIGINT DEFAULT NULL COMMENT '关联窗口ID（可选）',
  `window_name` VARCHAR(50) DEFAULT NULL COMMENT '窗口名称',
  `valid_start_date` DATE DEFAULT NULL COMMENT '有效期开始日期',
  `valid_end_date` DATE DEFAULT NULL COMMENT '有效期结束日期',
  `status` TINYINT DEFAULT 1 COMMENT '状态：1-有效，0-无效',
  `sort_order` INT DEFAULT 0 COMMENT '排序号',
  `create_time` DATETIME DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  `update_time` DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
  PRIMARY KEY (`id`),
  INDEX `idx_type` (`type`),
  INDEX `idx_status` (`status`),
  INDEX `idx_window_id` (`window_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='食安公示表';


-- 建议先备份数据
START TRANSACTION;

-- =========================
-- 1) BOM主表（dish_bom）
-- 说明：按菜品名称匹配 dish.id，不依赖固定ID
-- =========================
INSERT INTO dish_bom
(bom_no, bom_name, dish_id, dish_name, version_no, is_default, status, remark, create_time, update_time)
SELECT 'BOM-GBJD-V1', '宫保鸡丁-标准版', d.id, d.name, 1, 1, 1, '默认标准配方', NOW(), NOW()
FROM dish d WHERE d.name = '宫保鸡丁' LIMIT 1;

INSERT INTO dish_bom
(bom_no, bom_name, dish_id, dish_name, version_no, is_default, status, remark, create_time, update_time)
SELECT 'BOM-GBJD-V2', '宫保鸡丁-低油版', d.id, d.name, 2, 0, 1, '低油减盐版本', NOW(), NOW()
FROM dish d WHERE d.name = '宫保鸡丁' LIMIT 1;

INSERT INTO dish_bom
(bom_no, bom_name, dish_id, dish_name, version_no, is_default, status, remark, create_time, update_time)
SELECT 'BOM-YXRS-V1', '鱼香肉丝-标准版', d.id, d.name, 1, 1, 1, '默认标准配方', NOW(), NOW()
FROM dish d WHERE d.name = '鱼香肉丝' LIMIT 1;

INSERT INTO dish_bom
(bom_no, bom_name, dish_id, dish_name, version_no, is_default, status, remark, create_time, update_time)
SELECT 'BOM-XHSJD-V1', '西红柿炒鸡蛋-标准版', d.id, d.name, 1, 1, 1, '默认标准配方', NOW(), NOW()
FROM dish d WHERE d.name = '西红柿炒鸡蛋' LIMIT 1;

INSERT INTO dish_bom
(bom_no, bom_name, dish_id, dish_name, version_no, is_default, status, remark, create_time, update_time)
SELECT 'BOM-MPDF-V1', '麻婆豆腐-标准版', d.id, d.name, 1, 1, 1, '默认标准配方', NOW(), NOW()
FROM dish d WHERE d.name = '麻婆豆腐' LIMIT 1;

INSERT INTO dish_bom
(bom_no, bom_name, dish_id, dish_name, version_no, is_default, status, remark, create_time, update_time)
SELECT 'BOM-QJTD-V1', '青椒土豆丝-标准版', d.id, d.name, 1, 1, 1, '默认标准配方', NOW(), NOW()
FROM dish d WHERE d.name = '青椒土豆丝' LIMIT 1;

-- =========================
-- 2) BOM明细表（dish_bom_item）
-- =========================

-- 宫保鸡丁-标准版
INSERT INTO dish_bom_item (bom_id, ingredient_name, quantity, unit, loss_rate, sort_order, note, create_time, update_time)
SELECT b.id, '鸡胸肉', 200, 'g', 8.00, 1, '切丁腌制', NOW(), NOW() FROM dish_bom b WHERE b.bom_no='BOM-GBJD-V1';
INSERT INTO dish_bom_item SELECT b.id, '花生米', 50, 'g', 2.00, 2, '炸熟备用', NOW(), NOW() FROM dish_bom b WHERE b.bom_no='BOM-GBJD-V1';
INSERT INTO dish_bom_item SELECT b.id, '黄瓜丁', 100, 'g', 5.00, 3, '', NOW(), NOW() FROM dish_bom b WHERE b.bom_no='BOM-GBJD-V1';
INSERT INTO dish_bom_item SELECT b.id, '干辣椒', 8, 'g', 0.00, 4, '', NOW(), NOW() FROM dish_bom b WHERE b.bom_no='BOM-GBJD-V1';
INSERT INTO dish_bom_item SELECT b.id, '生抽', 10, 'ml', 0.00, 5, '', NOW(), NOW() FROM dish_bom b WHERE b.bom_no='BOM-GBJD-V1';
INSERT INTO dish_bom_item SELECT b.id, '香醋', 8, 'ml', 0.00, 6, '', NOW(), NOW() FROM dish_bom b WHERE b.bom_no='BOM-GBJD-V1';
INSERT INTO dish_bom_item SELECT b.id, '白糖', 6, 'g', 0.00, 7, '', NOW(), NOW() FROM dish_bom b WHERE b.bom_no='BOM-GBJD-V1';
INSERT INTO dish_bom_item SELECT b.id, '食盐', 2, 'g', 0.00, 8, '', NOW(), NOW() FROM dish_bom b WHERE b.bom_no='BOM-GBJD-V1';

-- 宫保鸡丁-低油版
INSERT INTO dish_bom_item SELECT b.id, '鸡胸肉', 200, 'g', 8.00, 1, '切丁腌制', NOW(), NOW() FROM dish_bom b WHERE b.bom_no='BOM-GBJD-V2';
INSERT INTO dish_bom_item SELECT b.id, '花生米', 40, 'g', 2.00, 2, '减少用量', NOW(), NOW() FROM dish_bom b WHERE b.bom_no='BOM-GBJD-V2';
INSERT INTO dish_bom_item SELECT b.id, '黄瓜丁', 120, 'g', 5.00, 3, '增加蔬菜比例', NOW(), NOW() FROM dish_bom b WHERE b.bom_no='BOM-GBJD-V2';
INSERT INTO dish_bom_item SELECT b.id, '干辣椒', 6, 'g', 0.00, 4, '', NOW(), NOW() FROM dish_bom b WHERE b.bom_no='BOM-GBJD-V2';
INSERT INTO dish_bom_item SELECT b.id, '生抽', 8, 'ml', 0.00, 5, '减盐', NOW(), NOW() FROM dish_bom b WHERE b.bom_no='BOM-GBJD-V2';
INSERT INTO dish_bom_item SELECT b.id, '香醋', 8, 'ml', 0.00, 6, '', NOW(), NOW() FROM dish_bom b WHERE b.bom_no='BOM-GBJD-V2';
INSERT INTO dish_bom_item SELECT b.id, '白糖', 5, 'g', 0.00, 7, '', NOW(), NOW() FROM dish_bom b WHERE b.bom_no='BOM-GBJD-V2';
INSERT INTO dish_bom_item SELECT b.id, '食盐', 1.5, 'g', 0.00, 8, '减盐', NOW(), NOW() FROM dish_bom b WHERE b.bom_no='BOM-GBJD-V2';

-- 鱼香肉丝
INSERT INTO dish_bom_item SELECT b.id, '里脊肉', 180, 'g', 8.00, 1, '', NOW(), NOW() FROM dish_bom b WHERE b.bom_no='BOM-YXRS-V1';
INSERT INTO dish_bom_item SELECT b.id, '木耳', 30, 'g', 5.00, 2, '泡发后计量', NOW(), NOW() FROM dish_bom b WHERE b.bom_no='BOM-YXRS-V1';
INSERT INTO dish_bom_item SELECT b.id, '胡萝卜丝', 40, 'g', 5.00, 3, '', NOW(), NOW() FROM dish_bom b WHERE b.bom_no='BOM-YXRS-V1';
INSERT INTO dish_bom_item SELECT b.id, '青椒丝', 40, 'g', 5.00, 4, '', NOW(), NOW() FROM dish_bom b WHERE b.bom_no='BOM-YXRS-V1';
INSERT INTO dish_bom_item SELECT b.id, '豆瓣酱', 15, 'g', 0.00, 5, '', NOW(), NOW() FROM dish_bom b WHERE b.bom_no='BOM-YXRS-V1';
INSERT INTO dish_bom_item SELECT b.id, '生抽', 8, 'ml', 0.00, 6, '', NOW(), NOW() FROM dish_bom b WHERE b.bom_no='BOM-YXRS-V1';
INSERT INTO dish_bom_item SELECT b.id, '香醋', 10, 'ml', 0.00, 7, '', NOW(), NOW() FROM dish_bom b WHERE b.bom_no='BOM-YXRS-V1';
INSERT INTO dish_bom_item SELECT b.id, '白糖', 6, 'g', 0.00, 8, '', NOW(), NOW() FROM dish_bom b WHERE b.bom_no='BOM-YXRS-V1';

-- 西红柿炒鸡蛋
INSERT INTO dish_bom_item SELECT b.id, '鸡蛋', 3, '个', 0.00, 1, '', NOW(), NOW() FROM dish_bom b WHERE b.bom_no='BOM-XHSJD-V1';
INSERT INTO dish_bom_item SELECT b.id, '西红柿', 250, 'g', 5.00, 2, '', NOW(), NOW() FROM dish_bom b WHERE b.bom_no='BOM-XHSJD-V1';
INSERT INTO dish_bom_item SELECT b.id, '食用油', 20, 'ml', 0.00, 3, '', NOW(), NOW() FROM dish_bom b WHERE b.bom_no='BOM-XHSJD-V1';
INSERT INTO dish_bom_item SELECT b.id, '食盐', 2, 'g', 0.00, 4, '', NOW(), NOW() FROM dish_bom b WHERE b.bom_no='BOM-XHSJD-V1';
INSERT INTO dish_bom_item SELECT b.id, '白糖', 3, 'g', 0.00, 5, '提鲜', NOW(), NOW() FROM dish_bom b WHERE b.bom_no='BOM-XHSJD-V1';

-- 麻婆豆腐
INSERT INTO dish_bom_item SELECT b.id, '北豆腐', 300, 'g', 3.00, 1, '', NOW(), NOW() FROM dish_bom b WHERE b.bom_no='BOM-MPDF-V1';
INSERT INTO dish_bom_item SELECT b.id, '牛肉末', 80, 'g', 5.00, 2, '', NOW(), NOW() FROM dish_bom b WHERE b.bom_no='BOM-MPDF-V1';
INSERT INTO dish_bom_item SELECT b.id, '郫县豆瓣酱', 20, 'g', 0.00, 3, '', NOW(), NOW() FROM dish_bom b WHERE b.bom_no='BOM-MPDF-V1';
INSERT INTO dish_bom_item SELECT b.id, '辣椒粉', 3, 'g', 0.00, 4, '', NOW(), NOW() FROM dish_bom b WHERE b.bom_no='BOM-MPDF-V1';
INSERT INTO dish_bom_item SELECT b.id, '花椒粉', 2, 'g', 0.00, 5, '', NOW(), NOW() FROM dish_bom b WHERE b.bom_no='BOM-MPDF-V1';
INSERT INTO dish_bom_item SELECT b.id, '生抽', 8, 'ml', 0.00, 6, '', NOW(), NOW() FROM dish_bom b WHERE b.bom_no='BOM-MPDF-V1';
INSERT INTO dish_bom_item SELECT b.id, '淀粉', 8, 'g', 0.00, 7, '勾芡', NOW(), NOW() FROM dish_bom b WHERE b.bom_no='BOM-MPDF-V1';

-- 青椒土豆丝
INSERT INTO dish_bom_item SELECT b.id, '土豆', 300, 'g', 12.00, 1, '去皮切丝', NOW(), NOW() FROM dish_bom b WHERE b.bom_no='BOM-QJTD-V1';
INSERT INTO dish_bom_item SELECT b.id, '青椒', 80, 'g', 5.00, 2, '', NOW(), NOW() FROM dish_bom b WHERE b.bom_no='BOM-QJTD-V1';
INSERT INTO dish_bom_item SELECT b.id, '蒜末', 10, 'g', 0.00, 3, '', NOW(), NOW() FROM dish_bom b WHERE b.bom_no='BOM-QJTD-V1';
INSERT INTO dish_bom_item SELECT b.id, '食用油', 20, 'ml', 0.00, 4, '', NOW(), NOW() FROM dish_bom b WHERE b.bom_no='BOM-QJTD-V1';
INSERT INTO dish_bom_item SELECT b.id, '食盐', 2, 'g', 0.00, 5, '', NOW(), NOW() FROM dish_bom b WHERE b.bom_no='BOM-QJTD-V1';
INSERT INTO dish_bom_item SELECT b.id, '白醋', 5, 'ml', 0.00, 6, '', NOW(), NOW() FROM dish_bom b WHERE b.bom_no='BOM-QJTD-V1';

COMMIT;
