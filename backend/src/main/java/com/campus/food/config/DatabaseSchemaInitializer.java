package com.campus.food.config;

import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;

@Component
public class DatabaseSchemaInitializer implements ApplicationRunner {

    private final JdbcTemplate jdbcTemplate;

    public DatabaseSchemaInitializer(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    @Override
    public void run(ApplicationArguments args) {
        ensureBatchTable();
        ensureCanteenRatingTable();
        ensureProductionTables();
        ensureBomTables();
        ensureAlertTable();
        ensureSampleDateTimeColumn();

        ensureColumn("sample_record", "window_name",
                "ALTER TABLE sample_record ADD COLUMN window_name VARCHAR(100) COMMENT 'window name snapshot'");
        ensureColumn("sample_record", "meal_time_name",
                "ALTER TABLE sample_record ADD COLUMN meal_time_name VARCHAR(50) COMMENT 'meal time snapshot'");
        ensureColumn("sample_record", "batch_no",
                "ALTER TABLE sample_record ADD COLUMN batch_no VARCHAR(255) COMMENT 'raw batch numbers'");
        ensureVarcharLengthAtLeast("sample_record", "batch_no", 2000,
                "ALTER TABLE sample_record MODIFY COLUMN batch_no VARCHAR(2000) COMMENT 'raw batch numbers'");
        ensureColumn("sample_record", "staff_name",
                "ALTER TABLE sample_record ADD COLUMN staff_name VARCHAR(50) COMMENT 'staff name snapshot'");
        ensureColumn("sample_record", "production_record_id",
                "ALTER TABLE sample_record ADD COLUMN production_record_id BIGINT COMMENT 'production record id'");
        ensureColumn("sample_record", "finished_batch_no",
                "ALTER TABLE sample_record ADD COLUMN finished_batch_no VARCHAR(50) COMMENT 'finished batch no'");

        ensureColumn("feedback", "window_name",
                "ALTER TABLE feedback ADD COLUMN window_name VARCHAR(100) COMMENT 'window name snapshot'");
        ensureColumn("feedback", "dish_name",
                "ALTER TABLE feedback ADD COLUMN dish_name VARCHAR(100) COMMENT 'dish name snapshot'");
        ensureColumn("feedback", "user_name",
                "ALTER TABLE feedback ADD COLUMN user_name VARCHAR(50) COMMENT 'user name'");

        ensureColumn("operation_log", "username",
                "ALTER TABLE operation_log ADD COLUMN username VARCHAR(50) COMMENT 'operator username'");

        ensureColumn("batch", "supplier_contact",
                "ALTER TABLE batch ADD COLUMN supplier_contact VARCHAR(100) COMMENT 'supplier contact'");
        ensureColumn("batch", "qualification_files",
                "ALTER TABLE batch ADD COLUMN qualification_files VARCHAR(2000) COMMENT 'qualification files'");
        ensureColumn("batch", "inspection_result",
                "ALTER TABLE batch ADD COLUMN inspection_result VARCHAR(255) COMMENT 'inspection result'");
        ensureColumn("batch", "remaining_quantity",
                "ALTER TABLE batch ADD COLUMN remaining_quantity DECIMAL(12,3) COMMENT 'remaining quantity'");
        ensureDecimalScaleAtLeast("batch", "quantity", 3,
                "ALTER TABLE batch MODIFY COLUMN quantity DECIMAL(12,3) COMMENT 'quantity'");
        ensureDecimalScaleAtLeast("batch", "remaining_quantity", 3,
                "ALTER TABLE batch MODIFY COLUMN remaining_quantity DECIMAL(12,3) COMMENT 'remaining quantity'");
        if (hasTable("batch") && hasColumn("batch", "remaining_quantity") && hasColumn("batch", "quantity")) {
            jdbcTemplate.execute("UPDATE batch SET remaining_quantity = quantity WHERE remaining_quantity IS NULL");
        }

        ensureColumn("dish_production_record", "meal_time_id",
                "ALTER TABLE dish_production_record ADD COLUMN meal_time_id BIGINT COMMENT 'meal time id'");
        ensureColumn("dish_production_record", "meal_time_name",
                "ALTER TABLE dish_production_record ADD COLUMN meal_time_name VARCHAR(50) COMMENT 'meal time snapshot'");
        ensureColumn("dish_production_record", "image_urls",
                "ALTER TABLE dish_production_record ADD COLUMN image_urls VARCHAR(2000) COMMENT 'image urls'");

        ensureIndex("sample_record", "idx_sample_record_finished_batch_no",
                "CREATE INDEX idx_sample_record_finished_batch_no ON sample_record(finished_batch_no)");
        ensureSampleProductionOneToOne();
        ensureIndex("feedback", "idx_feedback_sample_id",
                "CREATE INDEX idx_feedback_sample_id ON feedback(sample_id)");
    }

    private void ensureBatchTable() {
        if (hasTable("batch")) {
            return;
        }
        jdbcTemplate.execute(
                "CREATE TABLE batch (" +
                        "id BIGINT PRIMARY KEY AUTO_INCREMENT," +
                        "batch_no VARCHAR(50) NOT NULL UNIQUE COMMENT 'batch number'," +
                        "name VARCHAR(100) NOT NULL COMMENT 'batch name'," +
                        "supplier VARCHAR(100) COMMENT 'supplier'," +
                        "supplier_contact VARCHAR(100) COMMENT 'supplier contact'," +
                        "qualification_files VARCHAR(2000) COMMENT 'qualification files'," +
                        "inspection_result VARCHAR(255) COMMENT 'inspection result'," +
                        "production_date DATE COMMENT 'production date'," +
                        "expiry_date DATE COMMENT 'expiry date'," +
                        "quantity DECIMAL(12,3) COMMENT 'quantity'," +
                        "remaining_quantity DECIMAL(12,3) COMMENT 'remaining quantity'," +
                        "unit VARCHAR(20) COMMENT 'unit'," +
                        "status TINYINT NOT NULL DEFAULT 1 COMMENT '1 enabled 0 disabled'," +
                        "create_time DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP," +
                        "update_time DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP" +
                        ") COMMENT='raw material batches'"
        );
    }

    private void ensureCanteenRatingTable() {
        if (hasTable("canteen_rating")) {
            return;
        }
        jdbcTemplate.execute(
                "CREATE TABLE canteen_rating (" +
                        "id BIGINT PRIMARY KEY AUTO_INCREMENT," +
                        "user_id BIGINT NOT NULL COMMENT 'user id'," +
                        "user_name VARCHAR(50) COMMENT 'user name'," +
                        "canteen_name VARCHAR(100) NOT NULL COMMENT 'canteen name'," +
                        "score INT NOT NULL COMMENT 'rating 1-5'," +
                        "content VARCHAR(500) COMMENT 'rating content'," +
                        "create_time DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP," +
                        "update_time DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP," +
                        "UNIQUE KEY uk_canteen_rating_user (user_id, canteen_name)," +
                        "KEY idx_canteen_rating_canteen (canteen_name)" +
                        ") COMMENT='canteen ratings'"
        );
    }

    private void ensureProductionTables() {
        if (!hasTable("dish_production_record")) {
            jdbcTemplate.execute(
                    "CREATE TABLE dish_production_record (" +
                            "id BIGINT PRIMARY KEY AUTO_INCREMENT," +
                            "production_no VARCHAR(50) NOT NULL UNIQUE COMMENT 'production no'," +
                            "dish_id BIGINT NOT NULL COMMENT 'dish id'," +
                            "dish_name VARCHAR(100) NOT NULL COMMENT 'dish name snapshot'," +
                            "meal_time_id BIGINT COMMENT 'meal time id'," +
                            "meal_time_name VARCHAR(50) COMMENT 'meal time snapshot'," +
                            "window_id BIGINT NOT NULL COMMENT 'window id'," +
                            "window_name VARCHAR(100) COMMENT 'window name snapshot'," +
                            "producer_id BIGINT COMMENT 'producer id'," +
                            "producer_name VARCHAR(50) NOT NULL COMMENT 'producer name'," +
                            "finished_batch_no VARCHAR(50) NOT NULL UNIQUE COMMENT 'finished batch no'," +
                            "finished_quantity DECIMAL(12,3) COMMENT 'finished quantity'," +
                            "unit VARCHAR(20) COMMENT 'unit'," +
                            "production_time DATETIME NOT NULL COMMENT 'production time'," +
                            "note VARCHAR(500) COMMENT 'note'," +
                            "image_urls VARCHAR(2000) COMMENT 'image urls'," +
                            "create_time DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP," +
                            "update_time DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP" +
                            ") COMMENT='dish production records'"
            );
        }

        if (!hasTable("dish_production_ingredient")) {
            jdbcTemplate.execute(
                    "CREATE TABLE dish_production_ingredient (" +
                            "id BIGINT PRIMARY KEY AUTO_INCREMENT," +
                            "production_record_id BIGINT NOT NULL COMMENT 'production record id'," +
                            "batch_id BIGINT COMMENT 'raw batch id'," +
                            "batch_no VARCHAR(50) NOT NULL COMMENT 'raw batch no'," +
                            "ingredient_name VARCHAR(100) NOT NULL COMMENT 'ingredient name'," +
                            "quantity DECIMAL(12,3) COMMENT 'used quantity'," +
                            "unit VARCHAR(20) COMMENT 'unit'," +
                            "note VARCHAR(255) COMMENT 'note'," +
                            "create_time DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP" +
                            ") COMMENT='production ingredient details'"
            );
        }

        ensureIndex("dish_production_record", "idx_production_finished_batch_no",
                "CREATE INDEX idx_production_finished_batch_no ON dish_production_record(finished_batch_no)");
        ensureIndex("dish_production_record", "idx_production_dish_window",
                "CREATE INDEX idx_production_dish_window ON dish_production_record(dish_id, window_id)");
        ensureIndex("dish_production_ingredient", "idx_production_ingredient_record_id",
                "CREATE INDEX idx_production_ingredient_record_id ON dish_production_ingredient(production_record_id)");
        ensureIndex("dish_production_ingredient", "idx_production_ingredient_batch_no",
                "CREATE INDEX idx_production_ingredient_batch_no ON dish_production_ingredient(batch_no)");
    }

    private void ensureBomTables() {
        if (!hasTable("dish_bom")) {
            jdbcTemplate.execute(
                    "CREATE TABLE dish_bom (" +
                            "id BIGINT PRIMARY KEY AUTO_INCREMENT," +
                            "bom_no VARCHAR(50) NOT NULL COMMENT 'bom number'," +
                            "bom_name VARCHAR(100) NOT NULL COMMENT 'bom name'," +
                            "dish_id BIGINT NOT NULL COMMENT 'dish id'," +
                            "dish_name VARCHAR(100) COMMENT 'dish name snapshot'," +
                            "version_no INT NOT NULL DEFAULT 1 COMMENT 'version number'," +
                            "is_default TINYINT NOT NULL DEFAULT 0 COMMENT 'default bom for dish'," +
                            "status TINYINT NOT NULL DEFAULT 1 COMMENT '1 enabled 0 disabled'," +
                            "remark VARCHAR(500) COMMENT 'remark'," +
                            "create_time DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP," +
                            "update_time DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP" +
                            ") COMMENT='dish bom header'"
            );
        }

        if (!hasTable("dish_bom_item")) {
            jdbcTemplate.execute(
                    "CREATE TABLE dish_bom_item (" +
                            "id BIGINT PRIMARY KEY AUTO_INCREMENT," +
                            "bom_id BIGINT NOT NULL COMMENT 'bom id'," +
                            "ingredient_name VARCHAR(100) NOT NULL COMMENT 'ingredient name'," +
                            "quantity DECIMAL(10,2) NOT NULL COMMENT 'standard quantity'," +
                            "unit VARCHAR(20) NOT NULL COMMENT 'unit'," +
                            "loss_rate DECIMAL(5,2) DEFAULT 0.00 COMMENT 'loss rate percent'," +
                            "sort_order INT NOT NULL DEFAULT 0 COMMENT 'display order'," +
                            "note VARCHAR(255) COMMENT 'note'," +
                            "create_time DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP," +
                            "update_time DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP" +
                            ") COMMENT='dish bom items'"
            );
        }

        ensureUniqueIndex("dish_bom", "uk_dish_bom_no",
                "CREATE UNIQUE INDEX uk_dish_bom_no ON dish_bom(bom_no)");
        ensureIndex("dish_bom", "idx_dish_bom_dish_status",
                "CREATE INDEX idx_dish_bom_dish_status ON dish_bom(dish_id, status)");
        ensureUniqueIndex("dish_bom_item", "uk_dish_bom_item",
                "CREATE UNIQUE INDEX uk_dish_bom_item ON dish_bom_item(bom_id, ingredient_name)");
        ensureIndex("dish_bom_item", "idx_dish_bom_item_bom_id",
                "CREATE INDEX idx_dish_bom_item_bom_id ON dish_bom_item(bom_id)");

        ensureForeignKey("dish_bom", "dish_bom_ibfk_1",
                "ALTER TABLE dish_bom ADD CONSTRAINT dish_bom_ibfk_1 FOREIGN KEY (dish_id) REFERENCES dish(id)");
        ensureForeignKey("dish_bom_item", "dish_bom_item_ibfk_1",
                "ALTER TABLE dish_bom_item ADD CONSTRAINT dish_bom_item_ibfk_1 FOREIGN KEY (bom_id) REFERENCES dish_bom(id) ON DELETE CASCADE");
    }

    private void ensureSampleProductionOneToOne() {
        if (!hasTable("sample_record")
                || !hasTable("dish_production_record")
                || !hasColumn("sample_record", "production_record_id")) {
            return;
        }

        if (hasDuplicateSampleProductionBinding()) {
            ensureIndex("sample_record", "idx_sample_record_production_record_id",
                    "CREATE INDEX idx_sample_record_production_record_id ON sample_record(production_record_id)");
            return;
        }

        ensureUniqueIndex("sample_record", "uk_sample_record_production_record_id",
                "CREATE UNIQUE INDEX uk_sample_record_production_record_id ON sample_record(production_record_id)");

        if (!hasOrphanSampleProductionBinding()) {
            ensureForeignKey("sample_record", "sample_record_ibfk_6",
                    "ALTER TABLE sample_record ADD CONSTRAINT sample_record_ibfk_6 FOREIGN KEY (production_record_id) REFERENCES dish_production_record(id)");
        }
    }

    private void ensureAlertTable() {
        if (hasTable("system_alert")) {
            return;
        }
        jdbcTemplate.execute(
                "CREATE TABLE system_alert (" +
                        "id BIGINT PRIMARY KEY AUTO_INCREMENT," +
                        "alert_type VARCHAR(50) NOT NULL COMMENT 'alert type'," +
                        "alert_level VARCHAR(20) NOT NULL DEFAULT 'WARNING' COMMENT 'alert level'," +
                        "dedupe_key VARCHAR(120) NOT NULL COMMENT 'dedupe key'," +
                        "title VARCHAR(200) NOT NULL COMMENT 'title'," +
                        "content VARCHAR(1000) COMMENT 'content'," +
                        "related_type VARCHAR(50) COMMENT 'related object type'," +
                        "related_id BIGINT COMMENT 'related object id'," +
                        "related_no VARCHAR(100) COMMENT 'related object number'," +
                        "status VARCHAR(20) NOT NULL DEFAULT 'PENDING' COMMENT 'handling status'," +
                        "trigger_count INT NOT NULL DEFAULT 1 COMMENT 'trigger count'," +
                        "first_trigger_time DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP," +
                        "last_trigger_time DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP," +
                        "create_time DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP," +
                        "update_time DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP," +
                        "UNIQUE KEY uk_system_alert_dedupe (dedupe_key)" +
                        ") COMMENT='system alerts'"
        );
        ensureIndex("system_alert", "idx_system_alert_type_status",
                "CREATE INDEX idx_system_alert_type_status ON system_alert(alert_type, status)");
    }

    private void ensureColumn(String tableName, String columnName, String ddl) {
        if (!hasTable(tableName) || hasColumn(tableName, columnName)) {
            return;
        }
        jdbcTemplate.execute(ddl);
    }

    private void ensureIndex(String tableName, String indexName, String ddl) {
        if (!hasTable(tableName) || hasIndex(tableName, indexName)) {
            return;
        }
        jdbcTemplate.execute(ddl);
    }

    private void ensureDecimalScaleAtLeast(String tableName, String columnName, int expectedScale, String ddl) {
        if (!hasTable(tableName) || !hasColumn(tableName, columnName)) {
            return;
        }
        Integer currentScale = jdbcTemplate.queryForObject(
                "SELECT NUMERIC_SCALE FROM information_schema.columns " +
                        "WHERE table_schema = DATABASE() AND table_name = ? AND column_name = ?",
                Integer.class,
                tableName,
                columnName
        );
        if (currentScale == null || currentScale < expectedScale) {
            jdbcTemplate.execute(ddl);
        }
    }

    private void ensureVarcharLengthAtLeast(String tableName, String columnName, int expectedLength, String ddl) {
        if (!hasTable(tableName) || !hasColumn(tableName, columnName)) {
            return;
        }
        Integer currentLength = jdbcTemplate.queryForObject(
                "SELECT CHARACTER_MAXIMUM_LENGTH FROM information_schema.columns " +
                        "WHERE table_schema = DATABASE() AND table_name = ? AND column_name = ?",
                Integer.class,
                tableName,
                columnName
        );
        if (currentLength == null || currentLength < expectedLength) {
            jdbcTemplate.execute(ddl);
        }
    }

    private void ensureUniqueIndex(String tableName, String indexName, String ddl) {
        ensureIndex(tableName, indexName, ddl);
    }

    private void ensureForeignKey(String tableName, String constraintName, String ddl) {
        if (!hasTable(tableName) || hasConstraint(tableName, constraintName)) {
            return;
        }
        jdbcTemplate.execute(ddl);
    }

    private void ensureSampleDateTimeColumn() {
        if (!hasTable("sample_record") || !hasColumn("sample_record", "sample_date")) {
            return;
        }
        String dataType = jdbcTemplate.queryForObject(
                "SELECT DATA_TYPE FROM information_schema.columns " +
                        "WHERE table_schema = DATABASE() AND table_name = ? AND column_name = ?",
                String.class,
                "sample_record",
                "sample_date"
        );
        if (!"date".equalsIgnoreCase(dataType)) {
            return;
        }
        jdbcTemplate.execute(
                "ALTER TABLE sample_record " +
                        "MODIFY COLUMN sample_date DATETIME NOT NULL COMMENT 'sample time'"
        );
        jdbcTemplate.execute(
                "UPDATE sample_record " +
                        "SET sample_date = create_time " +
                        "WHERE create_time IS NOT NULL " +
                        "AND TIME(sample_date) = '00:00:00' " +
                        "AND DATE(create_time) = DATE(sample_date)"
        );
    }

    private boolean hasTable(String tableName) {
        Integer count = jdbcTemplate.queryForObject(
                "SELECT COUNT(*) FROM information_schema.tables " +
                        "WHERE table_schema = DATABASE() AND table_name = ?",
                Integer.class,
                tableName
        );
        return count != null && count > 0;
    }

    private boolean hasColumn(String tableName, String columnName) {
        Integer count = jdbcTemplate.queryForObject(
                "SELECT COUNT(*) FROM information_schema.columns " +
                        "WHERE table_schema = DATABASE() AND table_name = ? AND column_name = ?",
                Integer.class,
                tableName,
                columnName
        );
        return count != null && count > 0;
    }

    private boolean hasIndex(String tableName, String indexName) {
        Integer count = jdbcTemplate.queryForObject(
                "SELECT COUNT(*) FROM information_schema.statistics " +
                        "WHERE table_schema = DATABASE() AND table_name = ? AND index_name = ?",
                Integer.class,
                tableName,
                indexName
        );
        return count != null && count > 0;
    }

    private boolean hasConstraint(String tableName, String constraintName) {
        Integer count = jdbcTemplate.queryForObject(
                "SELECT COUNT(*) FROM information_schema.table_constraints " +
                        "WHERE table_schema = DATABASE() AND table_name = ? AND constraint_name = ?",
                Integer.class,
                tableName,
                constraintName
        );
        return count != null && count > 0;
    }

    private boolean hasDuplicateSampleProductionBinding() {
        Integer count = jdbcTemplate.queryForObject(
                "SELECT COUNT(*) FROM (" +
                        "SELECT production_record_id FROM sample_record " +
                        "WHERE production_record_id IS NOT NULL " +
                        "GROUP BY production_record_id HAVING COUNT(*) > 1" +
                        ") t",
                Integer.class
        );
        return count != null && count > 0;
    }

    private boolean hasOrphanSampleProductionBinding() {
        Integer count = jdbcTemplate.queryForObject(
                "SELECT COUNT(*) FROM sample_record sr " +
                        "LEFT JOIN dish_production_record dpr ON sr.production_record_id = dpr.id " +
                        "WHERE sr.production_record_id IS NOT NULL AND dpr.id IS NULL",
                Integer.class
        );
        return count != null && count > 0;
    }
}
