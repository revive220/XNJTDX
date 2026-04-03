package com.campus.food.service;

import com.baomidou.mybatisplus.extension.service.IService;
import com.campus.food.entity.SampleRule;

public interface SampleRuleService extends IService<SampleRule> {

    SampleRule saveRule(SampleRule rule);

    void updateRule(SampleRule rule);

    void setDefaultRule(Long id);
}
