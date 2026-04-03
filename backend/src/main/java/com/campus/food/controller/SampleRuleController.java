package com.campus.food.controller;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.campus.food.entity.SampleRule;
import com.campus.food.service.SampleRuleService;
import com.campus.food.vo.Result;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/rule")
public class SampleRuleController {

    @Autowired
    private SampleRuleService sampleRuleService;

    @GetMapping("/list")
    public Result<List<SampleRule>> list() {
        LambdaQueryWrapper<SampleRule> wrapper = new LambdaQueryWrapper<>();
        wrapper.eq(SampleRule::getStatus, 1);
        return Result.success(sampleRuleService.list(wrapper));
    }

    @GetMapping("/default")
    public Result<SampleRule> getDefault() {
        LambdaQueryWrapper<SampleRule> wrapper = new LambdaQueryWrapper<>();
        wrapper.eq(SampleRule::getIsDefault, 1).eq(SampleRule::getStatus, 1).last("LIMIT 1");
        return Result.success(sampleRuleService.getOne(wrapper));
    }

    @PostMapping
    public Result<SampleRule> save(@RequestBody SampleRule rule) {
        return Result.success(sampleRuleService.saveRule(rule));
    }

    @PutMapping
    public Result<?> update(@RequestBody SampleRule rule) {
        sampleRuleService.updateRule(rule);
        return Result.success();
    }

    @PostMapping("/{id}/default")
    public Result<?> setDefault(@PathVariable Long id) {
        sampleRuleService.setDefaultRule(id);
        return Result.success();
    }
}
