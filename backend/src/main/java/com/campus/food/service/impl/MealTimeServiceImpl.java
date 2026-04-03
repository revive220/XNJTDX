package com.campus.food.service.impl;

import com.baomidou.mybatisplus.extension.service.impl.ServiceImpl;
import com.campus.food.entity.MealTime;
import com.campus.food.mapper.MealTimeMapper;
import com.campus.food.service.MealTimeService;
import org.springframework.stereotype.Service;

@Service
public class MealTimeServiceImpl extends ServiceImpl<MealTimeMapper, MealTime> implements MealTimeService {
}
