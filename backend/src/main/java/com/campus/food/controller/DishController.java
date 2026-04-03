package com.campus.food.controller;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.baomidou.mybatisplus.core.metadata.IPage;
import com.baomidou.mybatisplus.extension.plugins.pagination.Page;
import com.campus.food.entity.Dish;
import com.campus.food.service.DishService;
import com.campus.food.vo.Result;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/dish")
public class DishController {

    @Autowired
    private DishService dishService;

    @GetMapping("/list")
    public Result<IPage<Dish>> list(
            @RequestParam(defaultValue = "1") Integer pageNum,
            @RequestParam(defaultValue = "10") Integer pageSize,
            @RequestParam(required = false) String name,
            @RequestParam(required = false) String category,
            @RequestParam(required = false) Long windowId) {
        LambdaQueryWrapper<Dish> wrapper = new LambdaQueryWrapper<>();
        if (name != null && !name.isEmpty()) wrapper.like(Dish::getName, name);
        if (category != null && !category.isEmpty()) wrapper.eq(Dish::getCategory, category);
        if (windowId != null) wrapper.eq(Dish::getWindowId, windowId);
        wrapper.eq(Dish::getStatus, 1).orderByDesc(Dish::getCreateTime);
        return Result.success(dishService.page(new Page<>(pageNum, pageSize), wrapper));
    }

    @GetMapping("/all")
    public Result<List<Dish>> all(@RequestParam(required = false) Long windowId) {
        LambdaQueryWrapper<Dish> wrapper = new LambdaQueryWrapper<>();
        if (windowId != null) wrapper.eq(Dish::getWindowId, windowId);
        wrapper.eq(Dish::getStatus, 1);
        return Result.success(dishService.list(wrapper));
    }

    @GetMapping("/{id}")
    public Result<Dish> detail(@PathVariable Long id) {
        return Result.success(dishService.getById(id));
    }

    @PostMapping
    public Result<Dish> save(@RequestBody Dish dish) {
        dishService.save(dish);
        return Result.success(dish);
    }

    @PutMapping
    public Result<?> update(@RequestBody Dish dish) {
        dishService.updateById(dish);
        return Result.success();
    }

    @DeleteMapping("/{id}")
    public Result<?> delete(@PathVariable Long id) {
        Dish dish = dishService.getById(id);
        if (dish != null) {
            dish.setStatus(0);
            dishService.updateById(dish);
        }
        return Result.success();
    }
}
