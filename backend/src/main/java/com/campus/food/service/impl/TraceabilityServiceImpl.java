package com.campus.food.service.impl;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.campus.food.dto.DishProductionDTO;
import com.campus.food.entity.Batch;
import com.campus.food.entity.DishProductionIngredient;
import com.campus.food.entity.DishProductionRecord;
import com.campus.food.entity.Feedback;
import com.campus.food.entity.SampleRecord;
import com.campus.food.mapper.BatchMapper;
import com.campus.food.mapper.DishProductionIngredientMapper;
import com.campus.food.mapper.DishProductionRecordMapper;
import com.campus.food.mapper.FeedbackMapper;
import com.campus.food.mapper.SampleRecordMapper;
import com.campus.food.service.DishProductionRecordService;
import com.campus.food.service.TraceabilityService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Service
public class TraceabilityServiceImpl implements TraceabilityService {

    @Autowired
    private DishProductionRecordService dishProductionRecordService;

    @Autowired
    private DishProductionRecordMapper dishProductionRecordMapper;

    @Autowired
    private DishProductionIngredientMapper dishProductionIngredientMapper;

    @Autowired
    private SampleRecordMapper sampleRecordMapper;

    @Autowired
    private FeedbackMapper feedbackMapper;

    @Autowired
    private BatchMapper batchMapper;

    @Override
    public Map<String, Object> trace(String type, String keyword) {
        if (!StringUtils.hasText(keyword)) {
            throw new RuntimeException("请输入追溯关键词");
        }
        String queryType = StringUtils.hasText(type) ? type.trim().toUpperCase() : "ALL";
        String queryKeyword = keyword.trim();

        LinkedHashMap<Long, DishProductionRecord> productionMap = new LinkedHashMap<Long, DishProductionRecord>();
        LinkedHashMap<Long, SampleRecord> sampleMap = new LinkedHashMap<Long, SampleRecord>();
        LinkedHashMap<Long, Feedback> feedbackMap = new LinkedHashMap<Long, Feedback>();
        LinkedHashMap<String, Batch> rawBatchMap = new LinkedHashMap<String, Batch>();
        String matchedBy = null;

        if ("ALL".equals(queryType) || "SAMPLE_NO".equals(queryType)) {
            SampleRecord sample = findSampleByNo(queryKeyword);
            if (sample != null) {
                matchedBy = matchedBy == null ? "SAMPLE_NO" : matchedBy;
                addSample(sampleMap, sample);
                enrichBySample(sample, productionMap, rawBatchMap, sampleMap, feedbackMap);
            }
        }
        if ("ALL".equals(queryType) || "FINISHED_BATCH_NO".equals(queryType)) {
            DishProductionRecord production = findProductionByFinishedBatch(queryKeyword);
            if (production != null) {
                matchedBy = matchedBy == null ? "FINISHED_BATCH_NO" : matchedBy;
                enrichByProduction(production, productionMap, rawBatchMap, sampleMap, feedbackMap);
            }
        }
        if ("ALL".equals(queryType) || "RAW_BATCH_NO".equals(queryType)) {
            List<DishProductionIngredient> ingredients = dishProductionIngredientMapper.selectList(
                    new LambdaQueryWrapper<DishProductionIngredient>()
                            .eq(DishProductionIngredient::getBatchNo, queryKeyword)
                            .orderByDesc(DishProductionIngredient::getId)
            );
            if (!ingredients.isEmpty()) {
                matchedBy = matchedBy == null ? "RAW_BATCH_NO" : matchedBy;
                for (DishProductionIngredient ingredient : ingredients) {
                    addRawBatch(rawBatchMap, ingredient.getBatchId(), ingredient.getBatchNo());
                    DishProductionRecord production = dishProductionRecordMapper.selectById(ingredient.getProductionRecordId());
                    if (production != null) {
                        enrichByProduction(production, productionMap, rawBatchMap, sampleMap, feedbackMap);
                    }
                }
            }
        }
        if ("ALL".equals(queryType) || "FEEDBACK_ID".equals(queryType)) {
            try {
                Long feedbackId = Long.valueOf(queryKeyword);
                Feedback feedback = feedbackMapper.selectById(feedbackId);
                if (feedback != null) {
                    matchedBy = matchedBy == null ? "FEEDBACK_ID" : matchedBy;
                    addFeedback(feedbackMap, feedback);
                    enrichByFeedback(feedback, productionMap, rawBatchMap, sampleMap, feedbackMap);
                }
            } catch (NumberFormatException ignored) {
            }
        }
        if ("ALL".equals(queryType) || "DISH_NAME".equals(queryType)) {
            List<DishProductionRecord> productions = dishProductionRecordMapper.selectList(
                    new LambdaQueryWrapper<DishProductionRecord>()
                            .like(DishProductionRecord::getDishName, queryKeyword)
                            .orderByDesc(DishProductionRecord::getProductionTime)
                            .last("LIMIT 20")
            );
            if (!productions.isEmpty()) {
                matchedBy = matchedBy == null ? "DISH_NAME" : matchedBy;
                for (DishProductionRecord production : productions) {
                    enrichByProduction(production, productionMap, rawBatchMap, sampleMap, feedbackMap);
                }
            }
        }

        Map<String, Object> result = new LinkedHashMap<String, Object>();
        result.put("matched", !productionMap.isEmpty() || !sampleMap.isEmpty() || !feedbackMap.isEmpty());
        result.put("matchedBy", matchedBy);
        result.put("queryType", queryType);
        result.put("keyword", queryKeyword);
        result.put("productionRecords", buildProductionViews(productionMap, sampleMap, feedbackMap));
        result.put("samples", new ArrayList<SampleRecord>(sampleMap.values()));
        result.put("feedbacks", new ArrayList<Feedback>(feedbackMap.values()));
        result.put("rawBatches", new ArrayList<Batch>(rawBatchMap.values()));

        Map<String, Object> summary = new LinkedHashMap<String, Object>();
        summary.put("productionCount", productionMap.size());
        summary.put("sampleCount", sampleMap.size());
        summary.put("feedbackCount", feedbackMap.size());
        summary.put("rawBatchCount", rawBatchMap.size());
        result.put("summary", summary);
        return result;
    }

    private void enrichByFeedback(Feedback feedback,
                                  LinkedHashMap<Long, DishProductionRecord> productionMap,
                                  LinkedHashMap<String, Batch> rawBatchMap,
                                  LinkedHashMap<Long, SampleRecord> sampleMap,
                                  LinkedHashMap<Long, Feedback> feedbackMap) {
        if (feedback.getSampleId() != null) {
            SampleRecord sample = sampleRecordMapper.selectById(feedback.getSampleId());
            if (sample != null) {
                addSample(sampleMap, sample);
                enrichBySample(sample, productionMap, rawBatchMap, sampleMap, feedbackMap);
            }
            return;
        }
        if (StringUtils.hasText(feedback.getDishName())) {
            List<DishProductionRecord> productions = dishProductionRecordMapper.selectList(
                    new LambdaQueryWrapper<DishProductionRecord>()
                            .like(DishProductionRecord::getDishName, feedback.getDishName())
                            .orderByDesc(DishProductionRecord::getProductionTime)
                            .last("LIMIT 10")
            );
            for (DishProductionRecord production : productions) {
                enrichByProduction(production, productionMap, rawBatchMap, sampleMap, feedbackMap);
            }
        }
    }

    private void enrichBySample(SampleRecord sample,
                                LinkedHashMap<Long, DishProductionRecord> productionMap,
                                LinkedHashMap<String, Batch> rawBatchMap,
                                LinkedHashMap<Long, SampleRecord> sampleMap,
                                LinkedHashMap<Long, Feedback> feedbackMap) {
        addSample(sampleMap, sample);
        DishProductionRecord production = null;
        if (sample.getProductionRecordId() != null) {
            production = dishProductionRecordMapper.selectById(sample.getProductionRecordId());
        }
        if (production == null && StringUtils.hasText(sample.getFinishedBatchNo())) {
            production = findProductionByFinishedBatch(sample.getFinishedBatchNo());
        }
        if (production != null) {
            enrichByProduction(production, productionMap, rawBatchMap, sampleMap, feedbackMap);
        }
        List<Feedback> feedbacks = feedbackMapper.selectList(new LambdaQueryWrapper<Feedback>()
                .eq(Feedback::getSampleId, sample.getId())
                .orderByDesc(Feedback::getCreateTime));
        for (Feedback feedback : feedbacks) {
            addFeedback(feedbackMap, feedback);
        }
    }

    private void enrichByProduction(DishProductionRecord production,
                                    LinkedHashMap<Long, DishProductionRecord> productionMap,
                                    LinkedHashMap<String, Batch> rawBatchMap,
                                    LinkedHashMap<Long, SampleRecord> sampleMap,
                                    LinkedHashMap<Long, Feedback> feedbackMap) {
        if (production == null || productionMap.containsKey(production.getId())) {
            return;
        }
        productionMap.put(production.getId(), production);
        List<DishProductionIngredient> ingredients = dishProductionIngredientMapper.selectList(
                new LambdaQueryWrapper<DishProductionIngredient>()
                        .eq(DishProductionIngredient::getProductionRecordId, production.getId())
                        .orderByAsc(DishProductionIngredient::getId)
        );
        for (DishProductionIngredient ingredient : ingredients) {
            addRawBatch(rawBatchMap, ingredient.getBatchId(), ingredient.getBatchNo());
        }

        List<SampleRecord> samples = sampleRecordMapper.selectList(new LambdaQueryWrapper<SampleRecord>()
                .eq(SampleRecord::getProductionRecordId, production.getId())
                .orderByDesc(SampleRecord::getSampleDate));
        for (SampleRecord sample : samples) {
            addSample(sampleMap, sample);
            List<Feedback> feedbacks = feedbackMapper.selectList(new LambdaQueryWrapper<Feedback>()
                    .eq(Feedback::getSampleId, sample.getId())
                    .orderByDesc(Feedback::getCreateTime));
            for (Feedback feedback : feedbacks) {
                addFeedback(feedbackMap, feedback);
            }
        }

        if (StringUtils.hasText(production.getFinishedBatchNo())) {
            List<Feedback> batchFeedbacks = feedbackMapper.selectList(new LambdaQueryWrapper<Feedback>()
                    .eq(Feedback::getFinishedBatchNo, production.getFinishedBatchNo())
                    .orderByDesc(Feedback::getCreateTime));
            for (Feedback feedback : batchFeedbacks) {
                addFeedback(feedbackMap, feedback);
            }
        }
    }

    private List<Map<String, Object>> buildProductionViews(LinkedHashMap<Long, DishProductionRecord> productionMap,
                                                           LinkedHashMap<Long, SampleRecord> sampleMap,
                                                           LinkedHashMap<Long, Feedback> feedbackMap) {
        List<Map<String, Object>> views = new ArrayList<Map<String, Object>>();
        for (DishProductionRecord production : productionMap.values()) {
            DishProductionDTO detail = dishProductionRecordService.getDetail(production.getId());
            Map<String, Object> item = new LinkedHashMap<String, Object>();
            item.put("id", production.getId());
            item.put("productionNo", production.getProductionNo());
            item.put("finishedBatchNo", production.getFinishedBatchNo());
            item.put("dishName", production.getDishName());
            item.put("windowName", production.getWindowName());
            item.put("producerName", production.getProducerName());
            item.put("productionTime", production.getProductionTime());
            item.put("finishedQuantity", production.getFinishedQuantity());
            item.put("unit", production.getUnit());
            item.put("note", production.getNote());
            item.put("ingredients", detail == null ? new ArrayList<Object>() : detail.getIngredients());

            int relatedSamples = 0;
            for (SampleRecord sample : sampleMap.values()) {
                if (production.getId().equals(sample.getProductionRecordId())) {
                    relatedSamples++;
                }
            }
            int relatedFeedbacks = 0;
            for (Feedback feedback : feedbackMap.values()) {
                if (feedback.getSampleId() != null) {
                    SampleRecord sample = sampleMap.get(feedback.getSampleId());
                    if (sample != null && production.getId().equals(sample.getProductionRecordId())) {
                        relatedFeedbacks++;
                        continue;
                    }
                }
                if (StringUtils.hasText(feedback.getFinishedBatchNo()) 
                        && feedback.getFinishedBatchNo().equals(production.getFinishedBatchNo())) {
                    relatedFeedbacks++;
                }
            }
            item.put("sampleCount", relatedSamples);
            item.put("feedbackCount", relatedFeedbacks);
            views.add(item);
        }
        return views;
    }

    private SampleRecord findSampleByNo(String sampleNo) {
        List<SampleRecord> list = sampleRecordMapper.selectList(
                new LambdaQueryWrapper<SampleRecord>().eq(SampleRecord::getSampleNo, sampleNo).last("LIMIT 1")
        );
        return list.isEmpty() ? null : list.get(0);
    }

    private DishProductionRecord findProductionByFinishedBatch(String finishedBatchNo) {
        List<DishProductionRecord> list = dishProductionRecordMapper.selectList(
                new LambdaQueryWrapper<DishProductionRecord>()
                        .eq(DishProductionRecord::getFinishedBatchNo, finishedBatchNo)
                        .last("LIMIT 1")
        );
        return list.isEmpty() ? null : list.get(0);
    }

    private void addRawBatch(LinkedHashMap<String, Batch> rawBatchMap, Long batchId, String batchNo) {
        if (batchId != null) {
            Batch batch = batchMapper.selectById(batchId);
            if (batch != null && StringUtils.hasText(batch.getBatchNo())) {
                rawBatchMap.put(batch.getBatchNo(), batch);
                return;
            }
        }
        if (StringUtils.hasText(batchNo)) {
            List<Batch> list = batchMapper.selectList(new LambdaQueryWrapper<Batch>()
                    .eq(Batch::getBatchNo, batchNo)
                    .last("LIMIT 1"));
            if (!list.isEmpty()) {
                rawBatchMap.put(list.get(0).getBatchNo(), list.get(0));
            }
        }
    }

    private void addSample(LinkedHashMap<Long, SampleRecord> sampleMap, SampleRecord sample) {
        if (sample != null && !sampleMap.containsKey(sample.getId())) {
            sampleMap.put(sample.getId(), sample);
        }
    }

    private void addFeedback(LinkedHashMap<Long, Feedback> feedbackMap, Feedback feedback) {
        if (feedback != null && !feedbackMap.containsKey(feedback.getId())) {
            feedbackMap.put(feedback.getId(), feedback);
        }
    }
}
