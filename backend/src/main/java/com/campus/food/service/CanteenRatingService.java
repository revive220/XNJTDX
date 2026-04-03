package com.campus.food.service;

import com.baomidou.mybatisplus.extension.service.IService;
import com.campus.food.dto.CanteenRatingDTO;
import com.campus.food.entity.CanteenRating;

import java.util.List;
import java.util.Map;

public interface CanteenRatingService extends IService<CanteenRating> {

    CanteenRating saveOrUpdateRating(Long userId, String userName, CanteenRatingDTO dto);

    List<Map<String, Object>> getRatingSummary(Long userId);
}
