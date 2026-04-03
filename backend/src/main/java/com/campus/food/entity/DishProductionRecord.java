package com.campus.food.entity;

import com.baomidou.mybatisplus.annotation.FieldFill;
import com.baomidou.mybatisplus.annotation.IdType;
import com.baomidou.mybatisplus.annotation.TableField;
import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableName;
import com.fasterxml.jackson.annotation.JsonFormat;
import lombok.Data;

import java.math.BigDecimal;
import java.util.Date;

@Data
@TableName("dish_production_record")
public class DishProductionRecord {
    @TableId(type = IdType.AUTO)
    private Long id;
    private String productionNo;
    private Long dishId;
    private String dishName;
    private Long mealTimeId;
    private String mealTimeName;
    private Long windowId;
    private String windowName;
    private Long producerId;
    private String producerName;
    private String finishedBatchNo;
    private BigDecimal finishedQuantity;
    private String unit;
    @JsonFormat(pattern = "yyyy-MM-dd HH:mm:ss", timezone = "Asia/Shanghai")
    private Date productionTime;
    private String note;
    private String imageUrls;
    @TableField(fill = FieldFill.INSERT)
    private Date createTime;
    @TableField(fill = FieldFill.INSERT_UPDATE)
    private Date updateTime;
}
