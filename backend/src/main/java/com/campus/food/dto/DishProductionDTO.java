package com.campus.food.dto;

import com.fasterxml.jackson.annotation.JsonFormat;
import lombok.Data;

import java.math.BigDecimal;
import java.util.Date;
import java.util.List;

@Data
public class DishProductionDTO {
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
    private List<IngredientItem> ingredients;

    @Data
    public static class IngredientItem {
        private Long id;
        private Long batchId;
        private String batchNo;
        private String ingredientName;
        private BigDecimal quantity;
        private String unit;
        private String note;
    }
}
