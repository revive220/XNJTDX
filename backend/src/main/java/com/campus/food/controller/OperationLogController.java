package com.campus.food.controller;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.baomidou.mybatisplus.core.metadata.IPage;
import com.baomidou.mybatisplus.extension.plugins.pagination.Page;
import com.campus.food.entity.OperationLog;
import com.campus.food.entity.SysUser;
import com.campus.food.service.OperationLogService;
import com.campus.food.service.SysUserService;
import com.campus.food.vo.Result;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.util.StringUtils;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/log")
public class OperationLogController {

    @Autowired
    private OperationLogService operationLogService;

    @Autowired
    private SysUserService sysUserService;

    @GetMapping("/list")
    public Result<IPage<OperationLog>> list(
            @RequestParam(defaultValue = "1") Integer pageNum,
            @RequestParam(defaultValue = "10") Integer pageSize,
            @RequestParam(required = false) String module) {
        LambdaQueryWrapper<OperationLog> wrapper = new LambdaQueryWrapper<>();
        if (StringUtils.hasText(module)) {
            wrapper.like(OperationLog::getModule, module.trim());
        }
        wrapper.orderByDesc(OperationLog::getCreateTime);

        IPage<OperationLog> page = operationLogService.page(new Page<>(pageNum, pageSize), wrapper);
        fillMissingUsernames(page.getRecords());
        return Result.success(page);
    }

    private void fillMissingUsernames(List<OperationLog> records) {
        if (records == null || records.isEmpty()) {
            return;
        }

        List<Long> userIds = records.stream()
                .filter(Objects::nonNull)
                .filter(item -> !StringUtils.hasText(item.getUsername()) && item.getUserId() != null)
                .map(OperationLog::getUserId)
                .distinct()
                .collect(Collectors.toList());
        if (userIds.isEmpty()) {
            return;
        }

        Map<Long, String> usernameMap = sysUserService.listByIds(userIds).stream()
                .collect(Collectors.toMap(SysUser::getId, SysUser::getUsername));
        for (OperationLog record : records) {
            if (record != null && !StringUtils.hasText(record.getUsername()) && record.getUserId() != null) {
                record.setUsername(usernameMap.get(record.getUserId()));
            }
        }
    }
}
