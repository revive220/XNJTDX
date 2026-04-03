package com.campus.food.entity;

import com.baomidou.mybatisplus.annotation.*;
import lombok.Data;
import java.util.Date;

@Data
@TableName("sample_destroy")
public class SampleDestroy {
    @TableId(type = IdType.AUTO)
    private Long id;
    private Long sampleId;
    private Date destroyTime;
    private String destroyImage;
    private Long operatorId;
    private String operatorName;
    private String remark;
    @TableField(fill = FieldFill.INSERT)
    private Date createTime;
}
