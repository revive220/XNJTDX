package com.campus.food.service.impl;

import com.baomidou.mybatisplus.extension.service.impl.ServiceImpl;
import com.campus.food.entity.Batch;
import com.campus.food.mapper.BatchMapper;
import com.campus.food.service.BatchService;
import org.springframework.stereotype.Service;

@Service
public class BatchServiceImpl extends ServiceImpl<BatchMapper, Batch> implements BatchService {
}
