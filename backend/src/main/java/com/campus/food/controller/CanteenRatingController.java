package com.campus.food.controller;

import com.campus.food.dto.CanteenRatingDTO;
import com.campus.food.entity.CanteenRating;
import com.campus.food.entity.SysUser;
import com.campus.food.service.CanteenRatingService;
import com.campus.food.service.SysUserService;
import com.campus.food.vo.Result;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.util.StringUtils;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/canteen-rating")
public class CanteenRatingController {

    @Autowired
    private CanteenRatingService canteenRatingService;

    @Autowired
    private SysUserService sysUserService;

    @GetMapping("/summary")
    public Result<List<Map<String, Object>>> summary() {
        Long userId = (Long) SecurityContextHolder.getContext().getAuthentication().getPrincipal();
        return Result.success(canteenRatingService.getRatingSummary(userId));
    }

    @PostMapping
    public Result<CanteenRating> saveOrUpdate(@RequestBody CanteenRatingDTO dto) {
        Long userId = (Long) SecurityContextHolder.getContext().getAuthentication().getPrincipal();
        SysUser user = sysUserService.getById(userId);
        String userName = user == null ? null : (StringUtils.hasText(user.getRealName()) ? user.getRealName() : user.getUsername());
        return Result.success(canteenRatingService.saveOrUpdateRating(userId, userName, dto));
    }
}
