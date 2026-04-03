package com.campus.food.service;

import com.baomidou.mybatisplus.extension.service.IService;
import com.campus.food.entity.SafetyPublicity;

import java.util.List;
import java.util.Map;

public interface SafetyPublicityService extends IService<SafetyPublicity> {
    List<SafetyPublicity> getByType(String type);
    Map<String, List<SafetyPublicity>> getAllGroupByType();
    SafetyPublicity create(SafetyPublicity publicity);
    SafetyPublicity update(SafetyPublicity publicity);
}
