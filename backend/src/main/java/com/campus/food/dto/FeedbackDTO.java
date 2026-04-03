package com.campus.food.dto;

import lombok.Data;

import java.math.BigDecimal;

@Data
public class FeedbackDTO {

    private Long windowId;

    private String windowName;

    private Long dishId;

    private String dishName;

    private String finishedBatchNo;

    private Long sampleId;

    private String type;

    private String content;

    private String images;

    private BigDecimal longitude;

    private BigDecimal latitude;
}
