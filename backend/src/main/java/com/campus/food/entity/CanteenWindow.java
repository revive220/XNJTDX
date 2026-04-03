package com.campus.food.entity;

import com.baomidou.mybatisplus.annotation.*;
import lombok.Data;
import java.math.BigDecimal;
import java.util.Date;

@Data
@TableName("canteen_window")
public class CanteenWindow {
    @TableId(type = IdType.AUTO)
    private Long id;
    private String name;
    private String canteenName;
    private String location;
    private BigDecimal longitude;
    private BigDecimal latitude;
    private Integer status;
    @TableField(fill = FieldFill.INSERT)
    private Date createTime;
    @TableField(fill = FieldFill.INSERT_UPDATE)
    private Date updateTime;
}
