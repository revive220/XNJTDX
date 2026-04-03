package com.campus.food.controller;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.campus.food.entity.MealTime;
import com.campus.food.service.MealTimeService;
import com.campus.food.vo.Result;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/mealtime")
public class MealTimeController {

    @Autowired
    private MealTimeService mealTimeService;

    @GetMapping("/list")
    public Result<List<MealTime>> list() {
        LambdaQueryWrapper<MealTime> wrapper = new LambdaQueryWrapper<>();
        wrapper.eq(MealTime::getStatus, 1);
        return Result.success(mealTimeService.list(wrapper));
    }

    @PostMapping
    public Result<MealTime> save(@RequestBody MealTime mealTime) {
        mealTimeService.save(mealTime);
        return Result.success(mealTime);
    }

    @PutMapping
    public Result<?> update(@RequestBody MealTime mealTime) {
        mealTimeService.updateById(mealTime);
        return Result.success();
    }
}
