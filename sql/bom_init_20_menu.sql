-- =========================================================
-- 食堂真实菜单（20道）BOM 初始化脚本（可重复执行）
-- 适用库：MySQL 8.x / 5.7
-- 说明：
-- 1) 先确保 dish 表里已存在对应菜名（中文需完全一致）
-- 2) 本脚本不会重复插入已有 bom_no，也不会重复插入同一 BOM 的同名原料
-- 3) 执行后会输出“未匹配到 dish 的菜名”，便于补齐菜品表
-- =========================================================

USE `campus_food`;

START TRANSACTION;

DROP TEMPORARY TABLE IF EXISTS tmp_bom_header;
CREATE TEMPORARY TABLE tmp_bom_header (
  dish_name   VARCHAR(100) NOT NULL,
  bom_no      VARCHAR(50)  NOT NULL,
  bom_name    VARCHAR(100) NOT NULL,
  version_no  INT NOT NULL DEFAULT 1,
  is_default  TINYINT NOT NULL DEFAULT 1,
  status      TINYINT NOT NULL DEFAULT 1,
  remark      VARCHAR(255) NULL,
  PRIMARY KEY (bom_no)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

INSERT INTO tmp_bom_header (dish_name, bom_no, bom_name, version_no, is_default, status, remark) VALUES
('宫保鸡丁',    'BOM-GBJD-V1',   '宫保鸡丁-标准版',    1, 1, 1, '标准配方'),
('麻婆豆腐',    'BOM-MPDF-V1',   '麻婆豆腐-标准版',    1, 1, 1, '标准配方'),
('红烧排骨',    'BOM-HSPG-V1',   '红烧排骨-标准版',    1, 1, 1, '标准配方'),
('清炒时蔬',    'BOM-QCSS-V1',   '清炒时蔬-标准版',    1, 1, 1, '标准配方'),
('番茄蛋汤',    'BOM-FQDT-V1',   '番茄蛋汤-标准版',    1, 1, 1, '标准配方'),
('鱼香肉丝',    'BOM-YXRS-V1',   '鱼香肉丝-标准版',    1, 1, 1, '标准配方'),
('西红柿炒鸡蛋','BOM-XHSJD-V1',  '西红柿炒鸡蛋-标准版', 1, 1, 1, '标准配方'),
('青椒土豆丝',  'BOM-QJTDS-V1',  '青椒土豆丝-标准版',  1, 1, 1, '标准配方'),
('红烧茄子',    'BOM-HSQZ-V1',   '红烧茄子-标准版',    1, 1, 1, '标准配方'),
('回锅肉',      'BOM-HGR-V1',    '回锅肉-标准版',      1, 1, 1, '标准配方'),
('可乐鸡翅',    'BOM-KLJC-V1',   '可乐鸡翅-标准版',    1, 1, 1, '标准配方'),
('青椒肉丝',    'BOM-QJRS-V1',   '青椒肉丝-标准版',    1, 1, 1, '标准配方'),
('土豆烧牛肉',  'BOM-TDSNR-V1',  '土豆烧牛肉-标准版',  1, 1, 1, '标准配方'),
('香菇青菜',    'BOM-XGQC-V1',   '香菇青菜-标准版',    1, 1, 1, '标准配方'),
('紫菜蛋花汤',  'BOM-ZCDHT-V1',  '紫菜蛋花汤-标准版',  1, 1, 1, '标准配方'),
('冬瓜排骨汤',  'BOM-DGPGT-V1',  '冬瓜排骨汤-标准版',  1, 1, 1, '标准配方'),
('扬州炒饭',    'BOM-YZCF-V1',   '扬州炒饭-标准版',    1, 1, 1, '标准配方'),
('蛋炒饭',      'BOM-DCF-V1',    '蛋炒饭-标准版',      1, 1, 1, '标准配方'),
('红烧鸡腿',    'BOM-HSJT-V1',   '红烧鸡腿-标准版',    1, 1, 1, '标准配方'),
('糖醋里脊',    'BOM-TCLJ-V1',   '糖醋里脊-标准版',    1, 1, 1, '标准配方');

INSERT INTO dish_bom
(bom_no, bom_name, dish_id, dish_name, version_no, is_default, status, remark, create_time, update_time)
SELECT h.bom_no, h.bom_name, d.id, d.name, h.version_no, h.is_default, h.status, h.remark, NOW(), NOW()
FROM tmp_bom_header h
JOIN dish d ON d.name = h.dish_name
WHERE NOT EXISTS (SELECT 1 FROM dish_bom b WHERE b.bom_no = h.bom_no);

DROP TEMPORARY TABLE IF EXISTS tmp_bom_item;
CREATE TEMPORARY TABLE tmp_bom_item (
  bom_no          VARCHAR(50)  NOT NULL,
  ingredient_name VARCHAR(100) NOT NULL,
  quantity        DECIMAL(10,2) NOT NULL,
  unit            VARCHAR(20)  NOT NULL,
  loss_rate       DECIMAL(5,2) NOT NULL DEFAULT 0.00,
  sort_order      INT NOT NULL,
  note            VARCHAR(255) NULL,
  PRIMARY KEY (bom_no, ingredient_name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
-- 1 宫保鸡丁
INSERT INTO tmp_bom_item VALUES ('BOM-GBJD-V1','鸡胸肉',200,'g',8.00,1,'切丁腌制');
INSERT INTO tmp_bom_item VALUES ('BOM-GBJD-V1','花生米',50,'g',2.00,2,'炸熟备用');
INSERT INTO tmp_bom_item VALUES ('BOM-GBJD-V1','黄瓜丁',100,'g',5.00,3,NULL);
INSERT INTO tmp_bom_item VALUES ('BOM-GBJD-V1','干辣椒',8,'g',0.00,4,NULL);
INSERT INTO tmp_bom_item VALUES ('BOM-GBJD-V1','生抽',10,'ml',0.00,5,NULL);
INSERT INTO tmp_bom_item VALUES ('BOM-GBJD-V1','香醋',8,'ml',0.00,6,NULL);
INSERT INTO tmp_bom_item VALUES ('BOM-GBJD-V1','白糖',6,'g',0.00,7,NULL);
INSERT INTO tmp_bom_item VALUES ('BOM-GBJD-V1','食盐',2,'g',0.00,8,NULL);

-- 2 麻婆豆腐
INSERT INTO tmp_bom_item VALUES ('BOM-MPDF-V1','北豆腐',300,'g',3.00,1,NULL);
INSERT INTO tmp_bom_item VALUES ('BOM-MPDF-V1','牛肉末',80,'g',5.00,2,NULL);
INSERT INTO tmp_bom_item VALUES ('BOM-MPDF-V1','郫县豆瓣酱',20,'g',0.00,3,NULL);
INSERT INTO tmp_bom_item VALUES ('BOM-MPDF-V1','花椒粉',2,'g',0.00,4,NULL);
INSERT INTO tmp_bom_item VALUES ('BOM-MPDF-V1','辣椒粉',3,'g',0.00,5,NULL);
INSERT INTO tmp_bom_item VALUES ('BOM-MPDF-V1','生抽',8,'ml',0.00,6,NULL);
INSERT INTO tmp_bom_item VALUES ('BOM-MPDF-V1','淀粉',8,'g',0.00,7,'勾芡');
INSERT INTO tmp_bom_item VALUES ('BOM-MPDF-V1','蒜末',10,'g',0.00,8,NULL);

-- 3 红烧排骨
INSERT INTO tmp_bom_item VALUES ('BOM-HSPG-V1','排骨',300,'g',8.00,1,NULL);
INSERT INTO tmp_bom_item VALUES ('BOM-HSPG-V1','姜片',10,'g',0.00,2,NULL);
INSERT INTO tmp_bom_item VALUES ('BOM-HSPG-V1','蒜瓣',10,'g',0.00,3,NULL);
INSERT INTO tmp_bom_item VALUES ('BOM-HSPG-V1','生抽',15,'ml',0.00,4,NULL);
INSERT INTO tmp_bom_item VALUES ('BOM-HSPG-V1','老抽',5,'ml',0.00,5,NULL);
INSERT INTO tmp_bom_item VALUES ('BOM-HSPG-V1','冰糖',8,'g',0.00,6,NULL);
INSERT INTO tmp_bom_item VALUES ('BOM-HSPG-V1','料酒',12,'ml',0.00,7,NULL);
INSERT INTO tmp_bom_item VALUES ('BOM-HSPG-V1','食盐',2,'g',0.00,8,NULL);

-- 4 清炒时蔬
INSERT INTO tmp_bom_item VALUES ('BOM-QCSS-V1','时令蔬菜',280,'g',6.00,1,NULL);
INSERT INTO tmp_bom_item VALUES ('BOM-QCSS-V1','蒜末',8,'g',0.00,2,NULL);
INSERT INTO tmp_bom_item VALUES ('BOM-QCSS-V1','食用油',15,'ml',0.00,3,NULL);
INSERT INTO tmp_bom_item VALUES ('BOM-QCSS-V1','食盐',2,'g',0.00,4,NULL);

-- 5 番茄蛋汤
INSERT INTO tmp_bom_item VALUES ('BOM-FQDT-V1','番茄',200,'g',5.00,1,NULL);
INSERT INTO tmp_bom_item VALUES ('BOM-FQDT-V1','鸡蛋',2,'个',0.00,2,NULL);
INSERT INTO tmp_bom_item VALUES ('BOM-FQDT-V1','清水',800,'ml',0.00,3,NULL);
INSERT INTO tmp_bom_item VALUES ('BOM-FQDT-V1','食盐',2,'g',0.00,4,NULL);
INSERT INTO tmp_bom_item VALUES ('BOM-FQDT-V1','香油',3,'ml',0.00,5,NULL);
INSERT INTO tmp_bom_item VALUES ('BOM-FQDT-V1','葱花',5,'g',0.00,6,NULL);

-- 6 鱼香肉丝
INSERT INTO tmp_bom_item VALUES ('BOM-YXRS-V1','里脊肉',180,'g',8.00,1,NULL);
INSERT INTO tmp_bom_item VALUES ('BOM-YXRS-V1','木耳',30,'g',5.00,2,'泡发后计量');
INSERT INTO tmp_bom_item VALUES ('BOM-YXRS-V1','胡萝卜丝',40,'g',5.00,3,NULL);
INSERT INTO tmp_bom_item VALUES ('BOM-YXRS-V1','青椒丝',40,'g',5.00,4,NULL);
INSERT INTO tmp_bom_item VALUES ('BOM-YXRS-V1','豆瓣酱',15,'g',0.00,5,NULL);
INSERT INTO tmp_bom_item VALUES ('BOM-YXRS-V1','生抽',8,'ml',0.00,6,NULL);
INSERT INTO tmp_bom_item VALUES ('BOM-YXRS-V1','香醋',10,'ml',0.00,7,NULL);
INSERT INTO tmp_bom_item VALUES ('BOM-YXRS-V1','白糖',6,'g',0.00,8,NULL);

-- 7 西红柿炒鸡蛋
INSERT INTO tmp_bom_item VALUES ('BOM-XHSJD-V1','鸡蛋',3,'个',0.00,1,NULL);
INSERT INTO tmp_bom_item VALUES ('BOM-XHSJD-V1','西红柿',250,'g',5.00,2,NULL);
INSERT INTO tmp_bom_item VALUES ('BOM-XHSJD-V1','食用油',20,'ml',0.00,3,NULL);
INSERT INTO tmp_bom_item VALUES ('BOM-XHSJD-V1','食盐',2,'g',0.00,4,NULL);
INSERT INTO tmp_bom_item VALUES ('BOM-XHSJD-V1','白糖',3,'g',0.00,5,'提鲜');

-- 8 青椒土豆丝
INSERT INTO tmp_bom_item VALUES ('BOM-QJTDS-V1','土豆',300,'g',12.00,1,'去皮切丝');
INSERT INTO tmp_bom_item VALUES ('BOM-QJTDS-V1','青椒',80,'g',5.00,2,NULL);
INSERT INTO tmp_bom_item VALUES ('BOM-QJTDS-V1','蒜末',10,'g',0.00,3,NULL);
INSERT INTO tmp_bom_item VALUES ('BOM-QJTDS-V1','食用油',20,'ml',0.00,4,NULL);
INSERT INTO tmp_bom_item VALUES ('BOM-QJTDS-V1','食盐',2,'g',0.00,5,NULL);
INSERT INTO tmp_bom_item VALUES ('BOM-QJTDS-V1','白醋',5,'ml',0.00,6,NULL);

-- 9 红烧茄子
INSERT INTO tmp_bom_item VALUES ('BOM-HSQZ-V1','茄子',320,'g',10.00,1,NULL);
INSERT INTO tmp_bom_item VALUES ('BOM-HSQZ-V1','青椒',60,'g',5.00,2,NULL);
INSERT INTO tmp_bom_item VALUES ('BOM-HSQZ-V1','蒜末',10,'g',0.00,3,NULL);
INSERT INTO tmp_bom_item VALUES ('BOM-HSQZ-V1','生抽',12,'ml',0.00,4,NULL);
INSERT INTO tmp_bom_item VALUES ('BOM-HSQZ-V1','白糖',4,'g',0.00,5,NULL);
INSERT INTO tmp_bom_item VALUES ('BOM-HSQZ-V1','淀粉',8,'g',0.00,6,NULL);
INSERT INTO tmp_bom_item VALUES ('BOM-HSQZ-V1','食用油',25,'ml',0.00,7,NULL);
INSERT INTO tmp_bom_item VALUES ('BOM-HSQZ-V1','食盐',2,'g',0.00,8,NULL);

-- 10 回锅肉
INSERT INTO tmp_bom_item VALUES ('BOM-HGR-V1','五花肉',220,'g',8.00,1,NULL);
INSERT INTO tmp_bom_item VALUES ('BOM-HGR-V1','青椒',80,'g',5.00,2,NULL);
INSERT INTO tmp_bom_item VALUES ('BOM-HGR-V1','蒜苗',40,'g',5.00,3,NULL);
INSERT INTO tmp_bom_item VALUES ('BOM-HGR-V1','豆瓣酱',18,'g',0.00,4,NULL);
INSERT INTO tmp_bom_item VALUES ('BOM-HGR-V1','生抽',10,'ml',0.00,5,NULL);
INSERT INTO tmp_bom_item VALUES ('BOM-HGR-V1','料酒',10,'ml',0.00,6,NULL);
-- 11 可乐鸡翅
INSERT INTO tmp_bom_item VALUES ('BOM-KLJC-V1','鸡翅中',280,'g',6.00,1,NULL);
INSERT INTO tmp_bom_item VALUES ('BOM-KLJC-V1','可乐',250,'ml',0.00,2,NULL);
INSERT INTO tmp_bom_item VALUES ('BOM-KLJC-V1','生抽',12,'ml',0.00,3,NULL);
INSERT INTO tmp_bom_item VALUES ('BOM-KLJC-V1','料酒',10,'ml',0.00,4,NULL);
INSERT INTO tmp_bom_item VALUES ('BOM-KLJC-V1','姜片',8,'g',0.00,5,NULL);
INSERT INTO tmp_bom_item VALUES ('BOM-KLJC-V1','食盐',1.5,'g',0.00,6,NULL);

-- 12 青椒肉丝
INSERT INTO tmp_bom_item VALUES ('BOM-QJRS-V1','瘦肉',180,'g',8.00,1,NULL);
INSERT INTO tmp_bom_item VALUES ('BOM-QJRS-V1','青椒',120,'g',5.00,2,NULL);
INSERT INTO tmp_bom_item VALUES ('BOM-QJRS-V1','红椒丝',30,'g',5.00,3,'配色');
INSERT INTO tmp_bom_item VALUES ('BOM-QJRS-V1','生抽',10,'ml',0.00,4,NULL);
INSERT INTO tmp_bom_item VALUES ('BOM-QJRS-V1','淀粉',6,'g',0.00,5,NULL);
INSERT INTO tmp_bom_item VALUES ('BOM-QJRS-V1','食用油',18,'ml',0.00,6,NULL);
INSERT INTO tmp_bom_item VALUES ('BOM-QJRS-V1','食盐',2,'g',0.00,7,NULL);

-- 13 土豆烧牛肉
INSERT INTO tmp_bom_item VALUES ('BOM-TDSNR-V1','牛肉',220,'g',8.00,1,NULL);
INSERT INTO tmp_bom_item VALUES ('BOM-TDSNR-V1','土豆',260,'g',10.00,2,NULL);
INSERT INTO tmp_bom_item VALUES ('BOM-TDSNR-V1','胡萝卜',60,'g',5.00,3,NULL);
INSERT INTO tmp_bom_item VALUES ('BOM-TDSNR-V1','姜片',10,'g',0.00,4,NULL);
INSERT INTO tmp_bom_item VALUES ('BOM-TDSNR-V1','生抽',12,'ml',0.00,5,NULL);
INSERT INTO tmp_bom_item VALUES ('BOM-TDSNR-V1','料酒',12,'ml',0.00,6,NULL);
INSERT INTO tmp_bom_item VALUES ('BOM-TDSNR-V1','食盐',2,'g',0.00,7,NULL);

-- 14 香菇青菜
INSERT INTO tmp_bom_item VALUES ('BOM-XGQC-V1','上海青',260,'g',6.00,1,NULL);
INSERT INTO tmp_bom_item VALUES ('BOM-XGQC-V1','香菇',80,'g',6.00,2,NULL);
INSERT INTO tmp_bom_item VALUES ('BOM-XGQC-V1','蒜末',8,'g',0.00,3,NULL);
INSERT INTO tmp_bom_item VALUES ('BOM-XGQC-V1','食用油',15,'ml',0.00,4,NULL);
INSERT INTO tmp_bom_item VALUES ('BOM-XGQC-V1','食盐',2,'g',0.00,5,NULL);

-- 15 紫菜蛋花汤
INSERT INTO tmp_bom_item VALUES ('BOM-ZCDHT-V1','紫菜',8,'g',0.00,1,NULL);
INSERT INTO tmp_bom_item VALUES ('BOM-ZCDHT-V1','鸡蛋',2,'个',0.00,2,NULL);
INSERT INTO tmp_bom_item VALUES ('BOM-ZCDHT-V1','清水',800,'ml',0.00,3,NULL);
INSERT INTO tmp_bom_item VALUES ('BOM-ZCDHT-V1','食盐',2,'g',0.00,4,NULL);
INSERT INTO tmp_bom_item VALUES ('BOM-ZCDHT-V1','香油',2,'ml',0.00,5,NULL);

-- 16 冬瓜排骨汤
INSERT INTO tmp_bom_item VALUES ('BOM-DGPGT-V1','排骨',260,'g',8.00,1,NULL);
INSERT INTO tmp_bom_item VALUES ('BOM-DGPGT-V1','冬瓜',300,'g',6.00,2,NULL);
INSERT INTO tmp_bom_item VALUES ('BOM-DGPGT-V1','姜片',10,'g',0.00,3,NULL);
INSERT INTO tmp_bom_item VALUES ('BOM-DGPGT-V1','清水',900,'ml',0.00,4,NULL);
INSERT INTO tmp_bom_item VALUES ('BOM-DGPGT-V1','食盐',2,'g',0.00,5,NULL);
INSERT INTO tmp_bom_item VALUES ('BOM-DGPGT-V1','葱花',5,'g',0.00,6,NULL);

-- 17 扬州炒饭
INSERT INTO tmp_bom_item VALUES ('BOM-YZCF-V1','米饭',300,'g',0.00,1,'隔夜饭更佳');
INSERT INTO tmp_bom_item VALUES ('BOM-YZCF-V1','鸡蛋',2,'个',0.00,2,NULL);
INSERT INTO tmp_bom_item VALUES ('BOM-YZCF-V1','火腿丁',40,'g',2.00,3,NULL);
INSERT INTO tmp_bom_item VALUES ('BOM-YZCF-V1','玉米粒',30,'g',2.00,4,NULL);
INSERT INTO tmp_bom_item VALUES ('BOM-YZCF-V1','青豆',30,'g',2.00,5,NULL);
INSERT INTO tmp_bom_item VALUES ('BOM-YZCF-V1','胡萝卜丁',30,'g',3.00,6,NULL);
INSERT INTO tmp_bom_item VALUES ('BOM-YZCF-V1','食盐',2,'g',0.00,7,NULL);

-- 18 蛋炒饭
INSERT INTO tmp_bom_item VALUES ('BOM-DCF-V1','米饭',300,'g',0.00,1,'隔夜饭更佳');
INSERT INTO tmp_bom_item VALUES ('BOM-DCF-V1','鸡蛋',2,'个',0.00,2,NULL);
INSERT INTO tmp_bom_item VALUES ('BOM-DCF-V1','葱花',8,'g',0.00,3,NULL);
INSERT INTO tmp_bom_item VALUES ('BOM-DCF-V1','食用油',15,'ml',0.00,4,NULL);
INSERT INTO tmp_bom_item VALUES ('BOM-DCF-V1','食盐',2,'g',0.00,5,NULL);

-- 19 红烧鸡腿
INSERT INTO tmp_bom_item VALUES ('BOM-HSJT-V1','鸡腿',320,'g',6.00,1,NULL);
INSERT INTO tmp_bom_item VALUES ('BOM-HSJT-V1','姜片',10,'g',0.00,2,NULL);
INSERT INTO tmp_bom_item VALUES ('BOM-HSJT-V1','蒜瓣',10,'g',0.00,3,NULL);
INSERT INTO tmp_bom_item VALUES ('BOM-HSJT-V1','生抽',15,'ml',0.00,4,NULL);
INSERT INTO tmp_bom_item VALUES ('BOM-HSJT-V1','老抽',5,'ml',0.00,5,NULL);
INSERT INTO tmp_bom_item VALUES ('BOM-HSJT-V1','料酒',10,'ml',0.00,6,NULL);
INSERT INTO tmp_bom_item VALUES ('BOM-HSJT-V1','冰糖',8,'g',0.00,7,NULL);
INSERT INTO tmp_bom_item VALUES ('BOM-HSJT-V1','食盐',2,'g',0.00,8,NULL);

-- 20 糖醋里脊
INSERT INTO tmp_bom_item VALUES ('BOM-TCLJ-V1','里脊肉',220,'g',8.00,1,NULL);
INSERT INTO tmp_bom_item VALUES ('BOM-TCLJ-V1','番茄酱',20,'g',0.00,2,NULL);
INSERT INTO tmp_bom_item VALUES ('BOM-TCLJ-V1','白糖',10,'g',0.00,3,NULL);
INSERT INTO tmp_bom_item VALUES ('BOM-TCLJ-V1','米醋',10,'ml',0.00,4,NULL);
INSERT INTO tmp_bom_item VALUES ('BOM-TCLJ-V1','淀粉',20,'g',0.00,5,'挂糊');
INSERT INTO tmp_bom_item VALUES ('BOM-TCLJ-V1','鸡蛋',1,'个',0.00,6,NULL);
INSERT INTO tmp_bom_item VALUES ('BOM-TCLJ-V1','食盐',1.5,'g',0.00,7,NULL);

INSERT INTO dish_bom_item
(bom_id, ingredient_name, quantity, unit, loss_rate, sort_order, note, create_time, update_time)
SELECT b.id, i.ingredient_name, i.quantity, i.unit, i.loss_rate, i.sort_order, i.note, NOW(), NOW()
FROM tmp_bom_item i
JOIN dish_bom b ON b.bom_no = i.bom_no
WHERE NOT EXISTS (
  SELECT 1 FROM dish_bom_item bi
  WHERE bi.bom_id = b.id
    AND bi.ingredient_name = i.ingredient_name
);

UPDATE dish_bom b
JOIN dish d ON d.id = b.dish_id
JOIN tmp_bom_header h ON h.bom_no = b.bom_no
SET b.dish_name = d.name
WHERE (b.dish_name IS NULL OR b.dish_name = '');

SELECT h.dish_name AS missing_dish_name
FROM tmp_bom_header h
LEFT JOIN dish d ON d.name = h.dish_name
WHERE d.id IS NULL
ORDER BY h.dish_name;

SELECT COUNT(*) AS total_bom_count
FROM dish_bom
WHERE bom_no IN (SELECT bom_no FROM tmp_bom_header);

SELECT COUNT(*) AS total_bom_item_count
FROM dish_bom_item bi
JOIN dish_bom b ON b.id = bi.bom_id
WHERE b.bom_no IN (SELECT bom_no FROM tmp_bom_header);

COMMIT;
