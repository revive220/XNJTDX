package com.campus.food.controller;

import com.baomidou.mybatisplus.core.metadata.IPage;
import com.campus.food.dto.DishProductionDTO;
import com.campus.food.entity.DishProductionRecord;
import com.campus.food.entity.SysUser;
import com.campus.food.service.DishProductionRecordService;
import com.campus.food.service.SysUserService;
import com.campus.food.vo.Result;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/production")
public class DishProductionRecordController {

    @Autowired
    private DishProductionRecordService dishProductionRecordService;

    @Autowired
    private SysUserService sysUserService;

    @GetMapping("/list")
    public Result<IPage<DishProductionRecord>> list(
            @RequestParam(defaultValue = "1") Integer pageNum,
            @RequestParam(defaultValue = "10") Integer pageSize,
            @RequestParam(required = false) String keyword,
            @RequestParam(required = false) Long windowId) {
        return Result.success(dishProductionRecordService.pageList(pageNum, pageSize, keyword, windowId));
    }

    @GetMapping("/all")
    public Result<List<DishProductionRecord>> all(
            @RequestParam(required = false) Long windowId,
            @RequestParam(required = false) Long dishId,
            @RequestParam(required = false) Long mealTimeId) {
        return Result.success(dishProductionRecordService.listAvailable(windowId, dishId, mealTimeId));
    }

    @GetMapping("/{id}")
    public Result<DishProductionDTO> detail(@PathVariable Long id) {
        return Result.success(dishProductionRecordService.getDetail(id));
    }

    @GetMapping("/finished-batch/{finishedBatchNo}")
    public Result<DishProductionDTO> byFinishedBatch(@PathVariable String finishedBatchNo) {
        return Result.success(dishProductionRecordService.getByFinishedBatchNo(finishedBatchNo));
    }

    @GetMapping("/next-finished-batch-no")
    public Result<Map<String, String>> nextFinishedBatchNo(
            @RequestParam Long mealTimeId,
            @RequestParam(required = false) Long productionTime) {
        String batchNo = dishProductionRecordService.generateFinishedBatchNo(
                mealTimeId,
                productionTime == null ? null : new java.util.Date(productionTime)
        );
        return Result.success(java.util.Collections.singletonMap("finishedBatchNo", batchNo));
    }

    @PostMapping
    public Result<DishProductionDTO> save(@RequestBody DishProductionDTO dto) {
        fillProducer(dto);
        return Result.success(dishProductionRecordService.saveRecord(dto));
    }

    @PutMapping
    public Result<DishProductionDTO> update(@RequestBody DishProductionDTO dto) {
        fillProducer(dto);
        return Result.success(dishProductionRecordService.updateRecord(dto));
    }

    private void fillProducer(DishProductionDTO dto) {
        if (dto == null) {
            return;
        }
        if (SecurityContextHolder.getContext().getAuthentication() == null
                || !(SecurityContextHolder.getContext().getAuthentication().getPrincipal() instanceof Long)) {
            return;
        }
        Long userId = (Long) SecurityContextHolder.getContext().getAuthentication().getPrincipal();
        if (dto.getProducerId() == null) {
            dto.setProducerId(userId);
        }
        if (dto.getProducerName() == null || dto.getProducerName().trim().isEmpty()) {
            SysUser user = sysUserService.getById(userId);
            if (user != null) {
                dto.setProducerName(user.getRealName() != null && !user.getRealName().trim().isEmpty()
                        ? user.getRealName().trim()
                        : user.getUsername());
            }
        }
    }
}
