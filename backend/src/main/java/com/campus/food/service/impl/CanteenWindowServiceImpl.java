package com.campus.food.service.impl;

import com.baomidou.mybatisplus.extension.service.impl.ServiceImpl;
import com.campus.food.entity.CanteenWindow;
import com.campus.food.mapper.CanteenWindowMapper;
import com.campus.food.service.CanteenWindowService;
import org.springframework.stereotype.Service;

@Service
public class CanteenWindowServiceImpl extends ServiceImpl<CanteenWindowMapper, CanteenWindow> implements CanteenWindowService {
}
