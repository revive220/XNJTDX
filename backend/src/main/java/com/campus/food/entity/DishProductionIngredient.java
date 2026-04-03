package com.campus.food.entity;

import com.baomidou.mybatisplus.annotation.FieldFill;
import com.baomidou.mybatisplus.annotation.IdType;
import com.baomidou.mybatisplus.annotation.TableField;
import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableName;
import lombok.Data;

import java.math.BigDecimal;
import java.util.Date;

@Data
@TableName("dish_production_ingredient")
public class DishProductionIngredient {
    @TableId(type = IdType.AUTO)
    private Long id;
    private Long productionRecordId;
    private Long batchId;
    private String batchNo;
    private String ingredientName;
    private BigDecimal quantity;
    private String unit;
    private String note;
    @TableField(fill = FieldFill.INSERT)
    private Date createTime;
}
