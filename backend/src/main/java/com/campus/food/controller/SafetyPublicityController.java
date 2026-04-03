package com.campus.food.controller;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.baomidou.mybatisplus.extension.plugins.pagination.Page;
import com.campus.food.entity.SafetyPublicity;
import com.campus.food.service.SafetyPublicityService;
import com.campus.food.vo.Result;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/safety-publicity")
public class SafetyPublicityController {

    @Autowired
    private SafetyPublicityService safetyPublicityService;

    @GetMapping("/list")
    public Result<Page<SafetyPublicity>> list(
            @RequestParam(defaultValue = "1") Integer pageNum,
            @RequestParam(defaultValue = "10") Integer pageSize,
            @RequestParam(required = false) String type) {
        LambdaQueryWrapper<SafetyPublicity> wrapper = new LambdaQueryWrapper<SafetyPublicity>();
        if (type != null && !type.isEmpty()) {
            wrapper.eq(SafetyPublicity::getType, type);
        }
        wrapper.orderByAsc(SafetyPublicity::getSortOrder);
        wrapper.orderByDesc(SafetyPublicity::getCreateTime);
        Page<SafetyPublicity> page = safetyPublicityService.page(new Page<>(pageNum, pageSize), wrapper);
        return Result.success(page);
    }

    @GetMapping("/grouped")
    public Result<Map<String, List<SafetyPublicity>>> getGrouped() {
        Map<String, List<SafetyPublicity>> result = safetyPublicityService.getAllGroupByType();
        return Result.success(result);
    }

    @GetMapping("/{id}")
    public Result<SafetyPublicity> getById(@PathVariable Long id) {
        SafetyPublicity publicity = safetyPublicityService.getById(id);
        return Result.success(publicity);
    }

    @PostMapping
    public Result<SafetyPublicity> create(@RequestBody SafetyPublicity publicity) {
        SafetyPublicity created = safetyPublicityService.create(publicity);
        return Result.success(created);
    }

    @PutMapping
    public Result<SafetyPublicity> update(@RequestBody SafetyPublicity publicity) {
        SafetyPublicity updated = safetyPublicityService.update(publicity);
        return Result.success(updated);
    }

    @DeleteMapping("/{id}")
    public Result<Boolean> delete(@PathVariable Long id) {
        boolean result = safetyPublicityService.removeById(id);
        return Result.success(result);
    }
}
