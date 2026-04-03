package com.campus.food.entity;

import com.baomidou.mybatisplus.annotation.*;
import lombok.Data;
import java.math.BigDecimal;
import java.util.Date;

@Data
@TableName("sample_record")
public class SampleRecord {
    @TableId(type = IdType.AUTO)
    private Long id;
    private String sampleNo;
    private Long dishId;
    private String dishName;
    private Long windowId;
    private String windowName;
    private Long mealTimeId;
    private String mealTimeName;
    private String batchNo;
    private Long productionRecordId;
    private String finishedBatchNo;
    private Date sampleDate;
    private BigDecimal weight;
    private BigDecimal temperature;
    private String imageUrl;
    private String qrCode;
    private Long staffId;
    private String staffName;
    private BigDecimal longitude;
    private BigDecimal latitude;
    private Integer locationValid;
    private Long ruleId;
    private Date expireTime;
    private String status;
    private String remark;
    @TableField(fill = FieldFill.INSERT)
    private Date createTime;
    @TableField(fill = FieldFill.INSERT_UPDATE)
    private Date updateTime;
}
