package com.campus.food.controller;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.baomidou.mybatisplus.core.metadata.IPage;
import com.baomidou.mybatisplus.extension.plugins.pagination.Page;
import com.campus.food.dto.FeedbackDTO;
import com.campus.food.entity.Feedback;
import com.campus.food.entity.SysUser;
import com.campus.food.service.FeedbackService;
import com.campus.food.service.SysUserService;
import com.campus.food.service.SystemAlertService;
import com.campus.food.vo.Result;
import org.springframework.beans.BeanUtils;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/feedback")
public class FeedbackController {

    @Autowired
    private FeedbackService feedbackService;

    @Autowired
    private SysUserService sysUserService;

    @Autowired
    private SystemAlertService systemAlertService;

    @PostMapping
    public Result<Feedback> create(@RequestBody FeedbackDTO dto) {
        Long userId = (Long) SecurityContextHolder.getContext().getAuthentication().getPrincipal();
        Feedback feedback = new Feedback();
        BeanUtils.copyProperties(dto, feedback);
        feedback.setUserId(userId);
        SysUser user = sysUserService.getById(userId);
        if (user != null) {
            feedback.setUserName(user.getRealName());
        }
        feedbackService.createFeedback(feedback);
        systemAlertService.refreshAlerts();
        return Result.success(feedback);
    }

    @GetMapping("/my")
    public Result<IPage<Feedback>> myFeedbacks(
            @RequestParam(defaultValue = "1") Integer pageNum,
            @RequestParam(defaultValue = "10") Integer pageSize) {
        Long userId = (Long) SecurityContextHolder.getContext().getAuthentication().getPrincipal();
        LambdaQueryWrapper<Feedback> wrapper = new LambdaQueryWrapper<>();
        wrapper.eq(Feedback::getUserId, userId).orderByDesc(Feedback::getCreateTime);
        IPage<Feedback> page = feedbackService.page(new Page<>(pageNum, pageSize), wrapper);
        return Result.success(page);
    }

    @GetMapping("/list")
    public Result<IPage<Feedback>> list(
            @RequestParam(defaultValue = "1") Integer pageNum,
            @RequestParam(defaultValue = "10") Integer pageSize,
            @RequestParam(required = false) String status) {
        LambdaQueryWrapper<Feedback> wrapper = new LambdaQueryWrapper<>();
        if (status != null && !status.isEmpty()) {
            wrapper.eq(Feedback::getStatus, status);
        }
        wrapper.orderByDesc(Feedback::getCreateTime);
        IPage<Feedback> page = feedbackService.page(new Page<>(pageNum, pageSize), wrapper);
        return Result.success(page);
    }

    @GetMapping("/{id}")
    public Result<Feedback> detail(@PathVariable Long id) {
        return Result.success(feedbackService.getById(id));
    }

    @PutMapping("/{id}/handle")
    public Result<?> handle(@PathVariable Long id, @RequestBody Feedback feedback) {
        Long userId = (Long) SecurityContextHolder.getContext().getAuthentication().getPrincipal();
        feedbackService.updateStatus(id, feedback.getStatus(), feedback.getReply(), userId);
        systemAlertService.refreshAlerts();
        return Result.success();
    }
}
