package com.campus.food.controller;

import com.baomidou.mybatisplus.core.metadata.IPage;
import com.campus.food.entity.SystemAlert;
import com.campus.food.service.SystemAlertService;
import com.campus.food.vo.Result;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

@RestController
@RequestMapping("/alert")
public class SystemAlertController {

    @Autowired
    private SystemAlertService systemAlertService;

    @GetMapping("/list")
    public Result<IPage<SystemAlert>> list(
            @RequestParam(defaultValue = "1") Integer pageNum,
            @RequestParam(defaultValue = "10") Integer pageSize,
            @RequestParam(required = false) String alertType,
            @RequestParam(required = false) String status) {
        return Result.success(systemAlertService.pageList(pageNum, pageSize, alertType, status));
    }

    @GetMapping("/summary")
    public Result<Map<String, Object>> summary() {
        return Result.success(systemAlertService.getSummary());
    }

    @PostMapping("/refresh")
    public Result<?> refresh() {
        systemAlertService.refreshAlerts();
        return Result.success();
    }

    @PutMapping("/{id}/status")
    public Result<?> updateStatus(@PathVariable Long id, @RequestParam String status) {
        systemAlertService.updateAlertStatus(id, status);
        return Result.success();
    }
}
