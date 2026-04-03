package com.campus.food.dto;

import lombok.Data;

@Data
public class SampleQueryDTO {

    private Integer pageNum = 1;

    private Integer pageSize = 10;

    private String sampleNo;

    private Long windowId;

    private Long mealTimeId;

    private String status;

    private String startDate;

    private String endDate;

    private Long staffId;
}
