package com.campus.food.entity;

import com.baomidou.mybatisplus.annotation.*;
import lombok.Data;
import java.math.BigDecimal;
import java.util.Date;

@Data
@TableName("sample_rule")
public class SampleRule {
    @TableId(type = IdType.AUTO)
    private Long id;
    private String ruleName;
    private Integer keepHours;
    private BigDecimal minWeight;
    private BigDecimal temperatureMin;
    private BigDecimal temperatureMax;
    private Integer fenceRadius;
    private Integer isDefault;
    private Integer status;
    @TableField(fill = FieldFill.INSERT)
    private Date createTime;
    @TableField(fill = FieldFill.INSERT_UPDATE)
    private Date updateTime;
}
