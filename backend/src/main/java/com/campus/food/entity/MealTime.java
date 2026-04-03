package com.campus.food.entity;

import com.baomidou.mybatisplus.annotation.*;
import lombok.Data;
import java.sql.Time;
import java.util.Date;

@Data
@TableName("meal_time")
public class MealTime {
    @TableId(type = IdType.AUTO)
    private Long id;
    private String name;
    private Time startTime;
    private Time endTime;
    private Integer status;
    @TableField(fill = FieldFill.INSERT)
    private Date createTime;
}
