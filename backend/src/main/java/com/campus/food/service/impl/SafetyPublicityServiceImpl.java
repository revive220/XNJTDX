package com.campus.food.service.impl;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.baomidou.mybatisplus.extension.service.impl.ServiceImpl;
import com.campus.food.entity.SafetyPublicity;
import com.campus.food.mapper.SafetyPublicityMapper;
import com.campus.food.service.SafetyPublicityService;
import org.springframework.stereotype.Service;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Service
public class SafetyPublicityServiceImpl extends ServiceImpl<SafetyPublicityMapper, SafetyPublicity> implements SafetyPublicityService {

    @Override
    public List<SafetyPublicity> getByType(String type) {
        LambdaQueryWrapper<SafetyPublicity> wrapper = new LambdaQueryWrapper<SafetyPublicity>();
        wrapper.eq(SafetyPublicity::getStatus, 1);
        if (type != null && !type.isEmpty()) {
            wrapper.eq(SafetyPublicity::getType, type);
        }
        wrapper.orderByAsc(SafetyPublicity::getSortOrder);
        wrapper.orderByDesc(SafetyPublicity::getCreateTime);
        return this.list(wrapper);
    }

    @Override
    public Map<String, List<SafetyPublicity>> getAllGroupByType() {
        List<SafetyPublicity> all = getByType(null);
        Map<String, List<SafetyPublicity>> result = new LinkedHashMap<String, List<SafetyPublicity>>();
        result.put("LICENSE", new ArrayList<SafetyPublicity>());
        result.put("HEALTH_CERT", new ArrayList<SafetyPublicity>());
        result.put("DISINFECTION", new ArrayList<SafetyPublicity>());
        result.put("MORNING_CHECK", new ArrayList<SafetyPublicity>());
        result.put("INSPECTION", new ArrayList<SafetyPublicity>());
        result.put("SPOT_CHECK", new ArrayList<SafetyPublicity>());
        for (SafetyPublicity item : all) {
            String type = item.getType();
            if (result.containsKey(type)) {
                result.get(type).add(item);
            }
        }
        return result;
    }

    @Override
    public SafetyPublicity create(SafetyPublicity publicity) {
        if (publicity.getStatus() == null) {
            publicity.setStatus(1);
        }
        if (publicity.getSortOrder() == null) {
            publicity.setSortOrder(0);
        }
        this.save(publicity);
        return publicity;
    }

    @Override
    public SafetyPublicity update(SafetyPublicity publicity) {
        this.updateById(publicity);
        return publicity;
    }
}
