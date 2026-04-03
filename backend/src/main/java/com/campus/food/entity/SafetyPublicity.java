package com.campus.food.entity;

import com.baomidou.mybatisplus.annotation.IdType;
import com.baomidou.mybatisplus.annotation.TableField;
import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableName;
import lombok.Data;

import java.util.Date;

@Data
@TableName("safety_publicity")
public class SafetyPublicity {
    @TableId(type = IdType.AUTO)
    private Long id;
    private String type;
    private String title;
    private String content;
    private String fileUrls;
    private Long windowId;
    private String windowName;
    private Date validStartDate;
    private Date validEndDate;
    private Integer status;
    private Integer sortOrder;
    @TableField(fill = com.baomidou.mybatisplus.annotation.FieldFill.INSERT)
    private Date createTime;
    private Date updateTime;
}
