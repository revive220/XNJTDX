package com.campus.food.service.impl;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.baomidou.mybatisplus.extension.service.impl.ServiceImpl;
import com.campus.food.entity.DishProductionRecord;
import com.campus.food.entity.Feedback;
import com.campus.food.entity.SampleRecord;
import com.campus.food.mapper.DishProductionRecordMapper;
import com.campus.food.mapper.FeedbackMapper;
import com.campus.food.mapper.SampleRecordMapper;
import com.campus.food.service.FeedbackService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;

import java.util.Date;
import java.util.List;

@Service
public class FeedbackServiceImpl extends ServiceImpl<FeedbackMapper, Feedback> implements FeedbackService {

    @Autowired
    private DishProductionRecordMapper dishProductionRecordMapper;

    @Autowired
    private SampleRecordMapper sampleRecordMapper;

    @Override
    public Feedback createFeedback(Feedback feedback) {
        if (feedback.getStatus() == null) {
            feedback.setStatus("PENDING");
        }

        if (StringUtils.hasText(feedback.getFinishedBatchNo())) {
            linkByFinishedBatchNo(feedback);
        }

        this.save(feedback);
        return feedback;
    }

    private void linkByFinishedBatchNo(Feedback feedback) {
        String batchNo = feedback.getFinishedBatchNo().trim();

        LambdaQueryWrapper<SampleRecord> sampleWrapper = new LambdaQueryWrapper<SampleRecord>();
        sampleWrapper.eq(SampleRecord::getFinishedBatchNo, batchNo)
                .orderByDesc(SampleRecord::getSampleDate)
                .last("LIMIT 1");
        SampleRecord sample = sampleRecordMapper.selectOne(sampleWrapper);

        if (sample != null) {
            feedback.setSampleId(sample.getId());
            if (feedback.getWindowId() == null && sample.getWindowId() != null) {
                feedback.setWindowId(sample.getWindowId());
                feedback.setWindowName(sample.getWindowName());
            }
            if (feedback.getDishId() == null && sample.getDishId() != null) {
                feedback.setDishId(sample.getDishId());
                feedback.setDishName(sample.getDishName());
            }
            return;
        }

        LambdaQueryWrapper<DishProductionRecord> productionWrapper = new LambdaQueryWrapper<DishProductionRecord>();
        productionWrapper.eq(DishProductionRecord::getFinishedBatchNo, batchNo)
                .last("LIMIT 1");
        DishProductionRecord production = dishProductionRecordMapper.selectOne(productionWrapper);

        if (production != null) {
            if (feedback.getWindowId() == null && production.getWindowId() != null) {
                feedback.setWindowId(production.getWindowId());
                feedback.setWindowName(production.getWindowName());
            }
            if (feedback.getDishId() == null && production.getDishId() != null) {
                feedback.setDishId(production.getDishId());
                feedback.setDishName(production.getDishName());
            }
        }
    }

    @Override
    public Feedback updateStatus(Long id, String status, String reply, Long handlerId) {
        Feedback feedback = this.getById(id);
        if (feedback == null) {
            throw new RuntimeException("反馈不存在");
        }
        feedback.setStatus(status);
        feedback.setReply(reply);
        feedback.setHandlerId(handlerId);
        feedback.setHandleTime(new Date());
        this.updateById(feedback);
        return feedback;
    }
}
