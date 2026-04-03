package com.campus.food.service;

import com.baomidou.mybatisplus.core.metadata.IPage;
import com.baomidou.mybatisplus.extension.service.IService;
import com.campus.food.dto.DishProductionDTO;
import com.campus.food.entity.DishProductionRecord;

import java.util.Date;
import java.util.List;

public interface DishProductionRecordService extends IService<DishProductionRecord> {

    DishProductionDTO saveRecord(DishProductionDTO dto);

    DishProductionDTO updateRecord(DishProductionDTO dto);

    DishProductionDTO getDetail(Long id);

    DishProductionDTO getByFinishedBatchNo(String finishedBatchNo);

    IPage<DishProductionRecord> pageList(Integer pageNum, Integer pageSize, String keyword, Long windowId);

    List<DishProductionRecord> listAvailable(Long windowId, Long dishId, Long mealTimeId);

    String generateFinishedBatchNo(Long mealTimeId, Date productionTime);
}
