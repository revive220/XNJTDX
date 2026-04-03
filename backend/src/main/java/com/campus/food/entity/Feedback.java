package com.campus.food.entity;

import com.baomidou.mybatisplus.annotation.*;
import lombok.Data;
import java.math.BigDecimal;
import java.util.Date;

@Data
@TableName("feedback")
public class Feedback {
    @TableId(type = IdType.AUTO)
    private Long id;
    private Long userId;
    private String userName;
    private Long windowId;
    private String windowName;
    private Long dishId;
    private String dishName;
    private String finishedBatchNo;
    private Long sampleId;
    private String type;
    private String content;
    @TableField("image_urls")
    private String images;
    private BigDecimal longitude;
    private BigDecimal latitude;
    private String status;
    private String reply;
    private Long handlerId;
    private Date handleTime;
    @TableField(fill = FieldFill.INSERT)
    private Date createTime;
    @TableField(fill = FieldFill.INSERT_UPDATE)
    private Date updateTime;
}
