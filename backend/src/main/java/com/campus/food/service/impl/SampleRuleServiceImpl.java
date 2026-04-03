package com.campus.food.service.impl;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.baomidou.mybatisplus.core.conditions.update.LambdaUpdateWrapper;
import com.baomidou.mybatisplus.extension.service.impl.ServiceImpl;
import com.campus.food.entity.SampleRule;
import com.campus.food.mapper.SampleRuleMapper;
import com.campus.food.service.SampleRuleService;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class SampleRuleServiceImpl extends ServiceImpl<SampleRuleMapper, SampleRule> implements SampleRuleService {

    @Override
    @Transactional
    public SampleRule saveRule(SampleRule rule) {
        normalizeRule(rule);
        if (!hasActiveDefaultRule()) {
            rule.setIsDefault(1);
        }
        if (Integer.valueOf(1).equals(rule.getIsDefault())) {
            clearDefaultFlag(null);
            rule.setStatus(1);
        }
        this.save(rule);
        return rule;
    }

    @Override
    @Transactional
    public void updateRule(SampleRule rule) {
        SampleRule existing = this.getById(rule.getId());
        if (existing == null) {
            throw new RuntimeException("留样规则不存在");
        }

        normalizeRule(rule);
        if (rule.getIsDefault() == null) {
            rule.setIsDefault(existing.getIsDefault());
        }
        if (rule.getStatus() == null) {
            rule.setStatus(existing.getStatus());
        }
        if (Integer.valueOf(1).equals(rule.getIsDefault())) {
            clearDefaultFlag(existing.getId());
            rule.setStatus(1);
        }
        this.updateById(rule);
    }

    @Override
    @Transactional
    public void setDefaultRule(Long id) {
        SampleRule target = this.getById(id);
        if (target == null) {
            throw new RuntimeException("留样规则不存在");
        }
        clearDefaultFlag(id);
        LambdaUpdateWrapper<SampleRule> updateWrapper = new LambdaUpdateWrapper<>();
        updateWrapper.eq(SampleRule::getId, id)
                .set(SampleRule::getIsDefault, 1)
                .set(SampleRule::getStatus, 1);
        this.update(updateWrapper);
    }

    private void normalizeRule(SampleRule rule) {
        if (rule.getStatus() == null) {
            rule.setStatus(1);
        }
        if (rule.getIsDefault() == null) {
            rule.setIsDefault(0);
        }
    }

    private boolean hasActiveDefaultRule() {
        LambdaQueryWrapper<SampleRule> wrapper = new LambdaQueryWrapper<>();
        wrapper.eq(SampleRule::getIsDefault, 1)
                .eq(SampleRule::getStatus, 1)
                .last("LIMIT 1");
        return this.getOne(wrapper) != null;
    }

    private void clearDefaultFlag(Long excludeId) {
        LambdaUpdateWrapper<SampleRule> updateWrapper = new LambdaUpdateWrapper<>();
        updateWrapper.eq(SampleRule::getIsDefault, 1)
                .set(SampleRule::getIsDefault, 0);
        if (excludeId != null) {
            updateWrapper.ne(SampleRule::getId, excludeId);
        }
        this.update(updateWrapper);
    }
}
