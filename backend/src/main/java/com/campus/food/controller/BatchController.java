package com.campus.food.controller;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.baomidou.mybatisplus.core.metadata.IPage;
import com.baomidou.mybatisplus.extension.plugins.pagination.Page;
import com.campus.food.entity.Batch;
import com.campus.food.service.BatchService;
import com.campus.food.vo.Result;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.*;
import org.springframework.util.StringUtils;

import java.math.BigDecimal;
import java.util.Date;
import java.util.List;

@RestController
@RequestMapping("/batch")
public class BatchController {

    @Autowired
    private BatchService batchService;

    @GetMapping("/list")
    public Result<IPage<Batch>> list(
            @RequestParam(defaultValue = "1") Integer pageNum,
            @RequestParam(defaultValue = "10") Integer pageSize,
            @RequestParam(required = false) String keyword) {
        LambdaQueryWrapper<Batch> wrapper = new LambdaQueryWrapper<>();
        if (keyword != null && !keyword.isEmpty()) {
            wrapper.and(query -> query.like(Batch::getBatchNo, keyword)
                    .or().like(Batch::getName, keyword)
                    .or().like(Batch::getSupplier, keyword)
                    .or().like(Batch::getSupplierContact, keyword));
        }
        wrapper.orderByDesc(Batch::getCreateTime);
        return Result.success(batchService.page(new Page<>(pageNum, pageSize), wrapper));
    }

    @GetMapping("/all")
    public Result<List<Batch>> all() {
        LambdaQueryWrapper<Batch> wrapper = new LambdaQueryWrapper<>();
        wrapper.eq(Batch::getStatus, 1).orderByDesc(Batch::getCreateTime);
        return Result.success(batchService.list(wrapper));
    }

    @GetMapping("/available")
    public Result<List<Batch>> available(@RequestParam(required = false) String keyword) {
        Date now = new Date();
        LambdaQueryWrapper<Batch> wrapper = new LambdaQueryWrapper<>();
        wrapper.eq(Batch::getStatus, 1)
                .and(q -> q.isNull(Batch::getExpiryDate).or().ge(Batch::getExpiryDate, now))
                .and(q -> q.isNotNull(Batch::getRemainingQuantity).gt(Batch::getRemainingQuantity, BigDecimal.ZERO)
                        .or().isNull(Batch::getRemainingQuantity).isNotNull(Batch::getQuantity).gt(Batch::getQuantity, BigDecimal.ZERO));
        if (keyword != null && !keyword.trim().isEmpty()) {
            String kw = keyword.trim();
            wrapper.and(q -> q.like(Batch::getBatchNo, kw)
                    .or().like(Batch::getName, kw)
                    .or().like(Batch::getSupplier, kw));
        }
        wrapper.orderByAsc(Batch::getExpiryDate).orderByDesc(Batch::getCreateTime);
        return Result.success(batchService.list(wrapper));
    }

    @PostMapping
    public Result<Batch> save(@RequestBody Batch batch) {
        if (!StringUtils.hasText(batch.getUnit())) {
            batch.setUnit("kg");
        }
        if (batch.getQuantity() != null) {
            if (batch.getQuantity().compareTo(BigDecimal.ZERO) <= 0) {
                throw new RuntimeException("批次数量必须大于0");
            }
            if (batch.getRemainingQuantity() == null) {
                batch.setRemainingQuantity(batch.getQuantity());
            }
        }
        if (batch.getRemainingQuantity() != null && batch.getRemainingQuantity().compareTo(BigDecimal.ZERO) < 0) {
            throw new RuntimeException("批次剩余量不能小于0");
        }
        batchService.save(batch);
        return Result.success(batch);
    }

    @PutMapping
    public Result<?> update(@RequestBody Batch batch) {
        if (batch.getId() == null) {
            throw new RuntimeException("批次ID不能为空");
        }
        Batch old = batchService.getById(batch.getId());
        if (old == null) {
            throw new RuntimeException("批次不存在");
        }
        if (!StringUtils.hasText(batch.getUnit()) && !StringUtils.hasText(old.getUnit())) {
            batch.setUnit("kg");
        }
        if (batch.getQuantity() != null && batch.getQuantity().compareTo(BigDecimal.ZERO) <= 0) {
            throw new RuntimeException("批次数量必须大于0");
        }
        if (batch.getRemainingQuantity() != null && batch.getRemainingQuantity().compareTo(BigDecimal.ZERO) < 0) {
            throw new RuntimeException("批次剩余量不能小于0");
        }
        if (batch.getQuantity() != null && batch.getRemainingQuantity() != null
                && batch.getRemainingQuantity().compareTo(batch.getQuantity()) > 0) {
            throw new RuntimeException("批次剩余量不能大于总量");
        }
        batchService.updateById(batch);
        return Result.success();
    }

    @DeleteMapping("/{id}")
    public Result<?> delete(@PathVariable Long id) {
        batchService.removeById(id);
        return Result.success();
    }
}
