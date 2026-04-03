package com.campus.food.dto;

import com.fasterxml.jackson.annotation.JsonFormat;
import lombok.Data;

import java.math.BigDecimal;
import java.util.Date;
import java.util.List;

@Data
public class DishBomDTO {
    private Long id;
    private String bomNo;
    private String bomName;
    private Long dishId;
    private String dishName;
    private Integer versionNo;
    private Integer isDefault;
    private Integer status;
    private String remark;
    @JsonFormat(pattern = "yyyy-MM-dd HH:mm:ss", timezone = "Asia/Shanghai")
    private Date createTime;
    @JsonFormat(pattern = "yyyy-MM-dd HH:mm:ss", timezone = "Asia/Shanghai")
    private Date updateTime;
    private List<Item> items;

    @Data
    public static class Item {
        private Long id;
        private Long bomId;
        private String ingredientName;
        private BigDecimal quantity;
        private String unit;
        private BigDecimal lossRate;
        private Integer sortOrder;
        private String note;
    }
}

