package com.campus.food.controller;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.baomidou.mybatisplus.core.metadata.IPage;
import com.baomidou.mybatisplus.extension.plugins.pagination.Page;
import com.campus.food.entity.Feedback;
import com.campus.food.entity.SampleDestroy;
import com.campus.food.entity.SampleRecord;
import com.campus.food.entity.SysUser;
import com.campus.food.service.FeedbackService;
import com.campus.food.service.SampleDestroyService;
import com.campus.food.service.SampleRecordService;
import com.campus.food.service.SysUserService;
import com.campus.food.vo.Result;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/user")
public class SysUserController {

    private static final Long SUPER_ADMIN_ID = 1L;

    @Autowired
    private SysUserService sysUserService;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @Autowired
    private SampleRecordService sampleRecordService;

    @Autowired
    private SampleDestroyService sampleDestroyService;

    @Autowired
    private FeedbackService feedbackService;

    @GetMapping("/list")
    public Result<IPage<SysUser>> list(
            @RequestParam(defaultValue = "1") Integer pageNum,
            @RequestParam(defaultValue = "10") Integer pageSize,
            @RequestParam(required = false) String role,
            @RequestParam(required = false) String keyword) {
        requireCurrentAdmin();

        LambdaQueryWrapper<SysUser> wrapper = new LambdaQueryWrapper<>();
        if (role != null && !role.isEmpty()) {
            wrapper.eq(SysUser::getRole, role);
        }
        if (keyword != null && !keyword.isEmpty()) {
            wrapper.and(w -> w.like(SysUser::getUsername, keyword)
                    .or().like(SysUser::getRealName, keyword));
        }
        wrapper.orderByDesc(SysUser::getCreateTime);

        IPage<SysUser> page = sysUserService.page(new Page<>(pageNum, pageSize), wrapper);
        page.getRecords().forEach(this::sanitizeUser);
        return Result.success(page);
    }

    @PostMapping
    public Result<SysUser> save(@RequestBody SysUser user) {
        SysUser currentUser = requireCurrentAdmin();
        if ("ADMIN".equals(user.getRole()) && !isSuperAdmin(currentUser)) {
            throw new RuntimeException("只有超级管理员可以创建管理员账号");
        }
        if (user.getPassword() == null || user.getPassword().trim().isEmpty()) {
            throw new RuntimeException("请输入密码");
        }
        if (user.getStatus() == null) {
            user.setStatus(1);
        }

        user.setPassword(passwordEncoder.encode(user.getPassword()));
        sysUserService.save(user);
        sanitizeUser(user);
        return Result.success(user);
    }

    @PutMapping
    public Result<?> update(@RequestBody SysUser user) {
        SysUser currentUser = requireCurrentAdmin();
        SysUser targetUser = sysUserService.getById(user.getId());
        if (targetUser == null) {
            throw new RuntimeException("用户不存在");
        }

        validateAdminOperation(currentUser, targetUser, user.getRole());
        if (user.getPassword() != null && !user.getPassword().isEmpty()) {
            user.setPassword(passwordEncoder.encode(user.getPassword()));
        } else {
            user.setPassword(null);
        }
        sysUserService.updateById(user);
        return Result.success();
    }

    @PutMapping("/{id}/status")
    public Result<?> toggleStatus(@PathVariable Long id) {
        SysUser currentUser = requireCurrentAdmin();
        SysUser targetUser = sysUserService.getById(id);
        if (targetUser == null) {
            throw new RuntimeException("用户不存在");
        }
        if (currentUser.getId().equals(id)) {
            throw new RuntimeException("不能禁用当前登录账号");
        }

        validateAdminOperation(currentUser, targetUser, targetUser.getRole());
        targetUser.setStatus(targetUser.getStatus() == 1 ? 0 : 1);
        sysUserService.updateById(targetUser);
        return Result.success();
    }

    @DeleteMapping("/{id}")
    public Result<?> delete(@PathVariable Long id) {
        SysUser currentUser = requireCurrentAdmin();
        SysUser targetUser = sysUserService.getById(id);
        if (targetUser == null) {
            throw new RuntimeException("用户不存在");
        }
        if (currentUser.getId().equals(id)) {
            throw new RuntimeException("不能删除当前登录账号");
        }

        validateAdminOperation(currentUser, targetUser, targetUser.getRole());
        validateUserCanBeDeleted(targetUser);
        sysUserService.removeById(id);
        return Result.success();
    }

    private SysUser requireCurrentAdmin() {
        Long userId = (Long) SecurityContextHolder.getContext().getAuthentication().getPrincipal();
        SysUser currentUser = sysUserService.getById(userId);
        if (currentUser == null || !"ADMIN".equals(currentUser.getRole())) {
            throw new RuntimeException("无权执行该操作");
        }
        return currentUser;
    }

    private void validateAdminOperation(SysUser currentUser, SysUser targetUser, String targetRole) {
        boolean currentIsSuperAdmin = isSuperAdmin(currentUser);

        if (isSuperAdmin(targetUser) && !currentIsSuperAdmin) {
            throw new RuntimeException("超级管理员不能被普通管理员修改、禁用或删除");
        }
        if ("ADMIN".equals(targetUser.getRole()) && !currentIsSuperAdmin) {
            throw new RuntimeException("只有超级管理员可以管理管理员账号");
        }
        if ("ADMIN".equals(targetRole) && !currentIsSuperAdmin) {
            throw new RuntimeException("只有超级管理员可以设置管理员角色");
        }
    }

    private void validateUserCanBeDeleted(SysUser user) {
        long sampleCount = sampleRecordService.count(
                new LambdaQueryWrapper<SampleRecord>().eq(SampleRecord::getStaffId, user.getId()));
        if (sampleCount > 0) {
            throw new RuntimeException("该用户已有留样记录，无法删除，请改为禁用");
        }

        long destroyCount = sampleDestroyService.count(
                new LambdaQueryWrapper<SampleDestroy>().eq(SampleDestroy::getOperatorId, user.getId()));
        if (destroyCount > 0) {
            throw new RuntimeException("该用户已有留样销毁记录，无法删除，请改为禁用");
        }

        long feedbackCount = feedbackService.count(
                new LambdaQueryWrapper<Feedback>()
                        .eq(Feedback::getUserId, user.getId())
                        .or()
                        .eq(Feedback::getHandlerId, user.getId()));
        if (feedbackCount > 0) {
            throw new RuntimeException("该用户已有反馈业务记录，无法删除，请改为禁用");
        }
    }

    private boolean isSuperAdmin(SysUser user) {
        return user != null
                && "ADMIN".equals(user.getRole())
                && (SUPER_ADMIN_ID.equals(user.getId()) || "admin".equalsIgnoreCase(user.getUsername()));
    }

    private void sanitizeUser(SysUser user) {
        user.setPassword(null);
        user.setSuperAdmin(isSuperAdmin(user));
    }
}
