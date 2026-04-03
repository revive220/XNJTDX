package com.campus.food.controller;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.campus.food.entity.CanteenWindow;
import com.campus.food.service.CanteenWindowService;
import com.campus.food.vo.Result;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/window")
public class CanteenWindowController {

    @Autowired
    private CanteenWindowService canteenWindowService;

    @GetMapping("/list")
    public Result<List<CanteenWindow>> list() {
        LambdaQueryWrapper<CanteenWindow> wrapper = new LambdaQueryWrapper<>();
        wrapper.eq(CanteenWindow::getStatus, 1);
        return Result.success(canteenWindowService.list(wrapper));
    }

    @GetMapping("/{id}")
    public Result<CanteenWindow> detail(@PathVariable Long id) {
        return Result.success(canteenWindowService.getById(id));
    }

    @PostMapping
    public Result<CanteenWindow> save(@RequestBody CanteenWindow window) {
        canteenWindowService.save(window);
        return Result.success(window);
    }

    @PutMapping
    public Result<?> update(@RequestBody CanteenWindow window) {
        canteenWindowService.updateById(window);
        return Result.success();
    }

    @DeleteMapping("/{id}")
    public Result<?> delete(@PathVariable Long id) {
        CanteenWindow w = canteenWindowService.getById(id);
        if (w != null) {
            w.setStatus(0);
            canteenWindowService.updateById(w);
        }
        return Result.success();
    }
}
