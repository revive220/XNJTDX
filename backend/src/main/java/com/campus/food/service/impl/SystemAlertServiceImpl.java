package com.campus.food.service.impl;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.baomidou.mybatisplus.core.metadata.IPage;
import com.baomidou.mybatisplus.extension.plugins.pagination.Page;
import com.baomidou.mybatisplus.extension.service.impl.ServiceImpl;
import com.campus.food.entity.Feedback;
import com.campus.food.entity.SampleRecord;
import com.campus.food.entity.SystemAlert;
import com.campus.food.mapper.FeedbackMapper;
import com.campus.food.mapper.SystemAlertMapper;
import com.campus.food.service.SampleRecordService;
import com.campus.food.service.SystemAlertService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;

import java.util.ArrayList;
import java.util.Arrays;
import java.util.Calendar;
import java.util.Date;
import java.util.HashMap;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;

@Service
public class SystemAlertServiceImpl extends ServiceImpl<SystemAlertMapper, SystemAlert> implements SystemAlertService {

    private static final String ALERT_SAMPLE_TIMEOUT = "SAMPLE_TIMEOUT";
    private static final String ALERT_DESTROY_TIMEOUT = "DESTROY_TIMEOUT";
    private static final String ALERT_FEEDBACK_CLUSTER = "FEEDBACK_CLUSTER";

    @Autowired
    private SampleRecordService sampleRecordService;

    @Autowired
    private FeedbackMapper feedbackMapper;

    @Override
    public void refreshAlerts() {
        Date now = new Date();
        Set<String> activeKeys = new HashSet<String>();
        refreshSampleTimeoutAlerts(now, activeKeys);
        refreshDestroyTimeoutAlerts(now, activeKeys);
        refreshFeedbackClusterAlerts(now, activeKeys);
        resolveInactiveAlerts(activeKeys);
    }

    @Override
    public IPage<SystemAlert> pageList(Integer pageNum, Integer pageSize, String alertType, String status) {
        Page<SystemAlert> page = new Page<SystemAlert>(pageNum, pageSize);
        LambdaQueryWrapper<SystemAlert> wrapper = new LambdaQueryWrapper<SystemAlert>();
        if (StringUtils.hasText(alertType)) {
            wrapper.eq(SystemAlert::getAlertType, alertType);
        }
        if (StringUtils.hasText(status)) {
            wrapper.eq(SystemAlert::getStatus, status);
        }
        wrapper.orderByAsc(SystemAlert::getStatus)
                .orderByDesc(SystemAlert::getLastTriggerTime)
                .orderByDesc(SystemAlert::getCreateTime);
        return this.page(page, wrapper);
    }

    @Override
    public Map<String, Object> getSummary() {
        refreshAlerts();
        Map<String, Object> result = new HashMap<String, Object>();
        result.put("sampleTimeoutCount", countByType(ALERT_SAMPLE_TIMEOUT));
        result.put("destroyTimeoutCount", countByType(ALERT_DESTROY_TIMEOUT));
        result.put("feedbackClusterCount", countByType(ALERT_FEEDBACK_CLUSTER));
        result.put("pendingCount", countPending());
        result.put("latestAlerts", this.list(new LambdaQueryWrapper<SystemAlert>()
                .in(SystemAlert::getStatus, Arrays.asList("PENDING", "PROCESSING"))
                .orderByDesc(SystemAlert::getLastTriggerTime)
                .last("LIMIT 5")));
        return result;
    }

    @Override
    public void updateAlertStatus(Long id, String status) {
        SystemAlert alert = this.getById(id);
        if (alert == null) {
            throw new RuntimeException("预警不存在");
        }
        alert.setStatus(status);
        this.updateById(alert);
    }

    private long countByType(String alertType) {
        return this.count(new LambdaQueryWrapper<SystemAlert>()
                .eq(SystemAlert::getAlertType, alertType)
                .in(SystemAlert::getStatus, Arrays.asList("PENDING", "PROCESSING")));
    }

    private long countPending() {
        return this.count(new LambdaQueryWrapper<SystemAlert>()
                .in(SystemAlert::getStatus, Arrays.asList("PENDING", "PROCESSING")));
    }

    private void refreshSampleTimeoutAlerts(Date now, Set<String> activeKeys) {
        List<SampleRecord> records = sampleRecordService.list(new LambdaQueryWrapper<SampleRecord>()
                .ne(SampleRecord::getStatus, "DESTROYED")
                .isNotNull(SampleRecord::getExpireTime)
                .le(SampleRecord::getExpireTime, now));
        for (SampleRecord record : records) {
            String dedupeKey = ALERT_SAMPLE_TIMEOUT + ":" + record.getId();
            activeKeys.add(dedupeKey);
            String title = "留样超时待处理";
            String content = "留样编号 " + safeText(record.getSampleNo()) + " 已超时，菜品 " + safeText(record.getDishName())
                    + "，成品批次 " + safeText(record.getFinishedBatchNo()) + "。";
            upsertAlert(dedupeKey, ALERT_SAMPLE_TIMEOUT, "WARNING", title, content,
                    "SAMPLE", record.getId(), record.getSampleNo(), 1, now);
        }
    }

    private void refreshDestroyTimeoutAlerts(Date now, Set<String> activeKeys) {
        Calendar calendar = Calendar.getInstance();
        calendar.setTime(now);
        calendar.add(Calendar.HOUR_OF_DAY, -24);
        Date deadline = calendar.getTime();
        List<SampleRecord> records = sampleRecordService.list(new LambdaQueryWrapper<SampleRecord>()
                .ne(SampleRecord::getStatus, "DESTROYED")
                .isNotNull(SampleRecord::getExpireTime)
                .le(SampleRecord::getExpireTime, deadline));
        for (SampleRecord record : records) {
            String dedupeKey = ALERT_DESTROY_TIMEOUT + ":" + record.getId();
            activeKeys.add(dedupeKey);
            String title = "销毁超时";
            String content = "留样编号 " + safeText(record.getSampleNo()) + " 超时后 24 小时仍未销毁，需立即处理。";
            upsertAlert(dedupeKey, ALERT_DESTROY_TIMEOUT, "HIGH", title, content,
                    "SAMPLE", record.getId(), record.getSampleNo(), 1, now);
        }
    }

    private void refreshFeedbackClusterAlerts(Date now, Set<String> activeKeys) {
        Calendar calendar = Calendar.getInstance();
        calendar.setTime(now);
        calendar.add(Calendar.HOUR_OF_DAY, -24);
        Date startTime = calendar.getTime();

        List<Feedback> complaints = feedbackMapper.selectList(new LambdaQueryWrapper<Feedback>()
                .eq(Feedback::getType, "COMPLAINT")
                .ge(Feedback::getCreateTime, startTime)
                .orderByDesc(Feedback::getCreateTime));
        Map<String, List<Feedback>> grouped = new LinkedHashMap<String, List<Feedback>>();
        for (Feedback feedback : complaints) {
            String groupKey = buildFeedbackGroupKey(feedback);
            if (!grouped.containsKey(groupKey)) {
                grouped.put(groupKey, new ArrayList<Feedback>());
            }
            grouped.get(groupKey).add(feedback);
        }

        for (Map.Entry<String, List<Feedback>> entry : grouped.entrySet()) {
            List<Feedback> group = entry.getValue();
            if (group.size() < 3) {
                continue;
            }
            Feedback latest = group.get(0);
            String dedupeKey = ALERT_FEEDBACK_CLUSTER + ":" + entry.getKey();
            activeKeys.add(dedupeKey);
            String title = "投诉异常聚集";
            String content = "24 小时内 " + safeText(latest.getWindowName()) + " / " + safeText(latest.getDishName())
                    + " 已累计 " + group.size() + " 条投诉。";
            upsertAlert(dedupeKey, ALERT_FEEDBACK_CLUSTER, "HIGH", title, content,
                    "FEEDBACK_CLUSTER", latest.getId(), entry.getKey(), group.size(), now);
        }
    }

    private void resolveInactiveAlerts(Set<String> activeKeys) {
        List<String> alertTypes = Arrays.asList(ALERT_SAMPLE_TIMEOUT, ALERT_DESTROY_TIMEOUT, ALERT_FEEDBACK_CLUSTER);
        LambdaQueryWrapper<SystemAlert> wrapper = new LambdaQueryWrapper<SystemAlert>();
        wrapper.in(SystemAlert::getAlertType, alertTypes)
                .in(SystemAlert::getStatus, Arrays.asList("PENDING", "PROCESSING"));
        if (!activeKeys.isEmpty()) {
            wrapper.notIn(SystemAlert::getDedupeKey, activeKeys);
        }
        List<SystemAlert> staleAlerts = this.list(wrapper);
        for (SystemAlert alert : staleAlerts) {
            alert.setStatus("RESOLVED");
            this.updateById(alert);
        }
    }

    private void upsertAlert(String dedupeKey, String alertType, String alertLevel, String title, String content,
                             String relatedType, Long relatedId, String relatedNo, Integer triggerCount, Date now) {
        LambdaQueryWrapper<SystemAlert> wrapper = new LambdaQueryWrapper<SystemAlert>();
        wrapper.eq(SystemAlert::getDedupeKey, dedupeKey).last("LIMIT 1");
        SystemAlert alert = this.getOne(wrapper);
        if (alert == null) {
            alert = new SystemAlert();
            alert.setDedupeKey(dedupeKey);
            alert.setAlertType(alertType);
            alert.setFirstTriggerTime(now);
        }
        alert.setAlertLevel(alertLevel);
        alert.setTitle(title);
        alert.setContent(content);
        alert.setRelatedType(relatedType);
        alert.setRelatedId(relatedId);
        alert.setRelatedNo(relatedNo);
        alert.setTriggerCount(triggerCount != null ? triggerCount : 1);
        alert.setLastTriggerTime(now);
        if (!"PROCESSING".equals(alert.getStatus())) {
            alert.setStatus("PENDING");
        }
        if (alert.getId() == null) {
            this.save(alert);
        } else {
            this.updateById(alert);
        }
    }

    private String buildFeedbackGroupKey(Feedback feedback) {
        String windowPart = feedback.getWindowId() != null ? String.valueOf(feedback.getWindowId()) : safeText(feedback.getWindowName());
        String dishPart = feedback.getDishId() != null ? String.valueOf(feedback.getDishId()) : safeText(feedback.getDishName());
        return windowPart + "#" + dishPart;
    }

    private String safeText(String value) {
        return StringUtils.hasText(value) ? value.trim() : "-";
    }
}
