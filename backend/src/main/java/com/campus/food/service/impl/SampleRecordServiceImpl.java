package com.campus.food.service.impl;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.baomidou.mybatisplus.core.metadata.IPage;
import com.baomidou.mybatisplus.extension.plugins.pagination.Page;
import com.baomidou.mybatisplus.extension.service.impl.ServiceImpl;
import com.campus.food.entity.CanteenWindow;
import com.campus.food.entity.DishProductionIngredient;
import com.campus.food.entity.DishProductionRecord;
import com.campus.food.entity.SampleRecord;
import com.campus.food.entity.SampleRule;
import com.campus.food.mapper.CanteenWindowMapper;
import com.campus.food.mapper.DishProductionIngredientMapper;
import com.campus.food.mapper.DishProductionRecordMapper;
import com.campus.food.mapper.SampleRecordMapper;
import com.campus.food.mapper.SampleRuleMapper;
import com.campus.food.service.SampleRecordService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;

import java.math.BigDecimal;
import java.text.SimpleDateFormat;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Calendar;
import java.util.Collections;
import java.util.Date;
import java.util.HashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;

@Service
public class SampleRecordServiceImpl extends ServiceImpl<SampleRecordMapper, SampleRecord> implements SampleRecordService {

    private static final double EARTH_RADIUS = 6371000;
    private static final int EXPIRING_WINDOW_HOURS = 24;
    private static final int SAMPLE_BATCH_NO_MAX_LEN = 2000;

    @Autowired
    private SampleRuleMapper sampleRuleMapper;

    @Autowired
    private CanteenWindowMapper canteenWindowMapper;

    @Autowired
    private DishProductionRecordMapper dishProductionRecordMapper;

    @Autowired
    private DishProductionIngredientMapper dishProductionIngredientMapper;

    @Override
    public SampleRecord createSample(SampleRecord sampleRecord) {
        sampleRecord.setSampleNo(generateSampleNo());
        if (sampleRecord.getStatus() == null) {
            sampleRecord.setStatus("NORMAL");
        }
        if (sampleRecord.getSampleDate() == null) {
            sampleRecord.setSampleDate(new Date());
        }

        DishProductionRecord productionRecord = resolveProductionRecord(sampleRecord);
        if (productionRecord == null) {
            throw new RuntimeException("留样必须绑定成品批次号或制作记录");
        }
        fillTraceabilityFields(sampleRecord, productionRecord);
        ensureProductionRecordNotSampled(sampleRecord.getProductionRecordId());

        SampleRule rule = getSampleRule(sampleRecord.getRuleId());
        if (rule == null) {
            throw new RuntimeException("未找到可用的留样规则，请先在管理端启用一条默认规则");
        }
        sampleRecord.setRuleId(rule.getId());

        validateByRule(sampleRecord, rule);

        if (sampleRecord.getLongitude() != null && sampleRecord.getLatitude() != null
                && sampleRecord.getWindowId() != null) {
            boolean locationValid = validateLocation(
                    sampleRecord.getLongitude(),
                    sampleRecord.getLatitude(),
                    sampleRecord.getWindowId(),
                    rule.getFenceRadius()
            );
            sampleRecord.setLocationValid(locationValid ? 1 : 0);
        }

        if (rule.getKeepHours() != null) {
            Calendar calendar = Calendar.getInstance();
            calendar.setTime(sampleRecord.getSampleDate());
            calendar.add(Calendar.HOUR_OF_DAY, rule.getKeepHours());
            sampleRecord.setExpireTime(calendar.getTime());
        }

        this.save(sampleRecord);
        return sampleRecord;
    }

    @Override
    public IPage<SampleRecord> querySamples(Integer pageNum, Integer pageSize,
                                            String startDate, String endDate,
                                            Long windowId, String status) {
        return querySamples(pageNum, pageSize, null, startDate, endDate, windowId, null, status, null);
    }

    @Override
    public IPage<SampleRecord> querySamples(Integer pageNum, Integer pageSize,
                                            String startDate, String endDate,
                                            Long windowId, String status, Long staffId) {
        return querySamples(pageNum, pageSize, null, startDate, endDate, windowId, null, status, staffId);
    }

    @Override
    public IPage<SampleRecord> querySamples(Integer pageNum, Integer pageSize,
                                            String sampleNo, String startDate, String endDate,
                                            Long windowId, Long mealTimeId, String status, Long staffId) {
        Page<SampleRecord> page = new Page<SampleRecord>(pageNum, pageSize);
        LambdaQueryWrapper<SampleRecord> wrapper = new LambdaQueryWrapper<SampleRecord>();

        if (staffId != null) {
            wrapper.eq(SampleRecord::getStaffId, staffId);
        }
        if (StringUtils.hasText(sampleNo)) {
            wrapper.like(SampleRecord::getSampleNo, sampleNo.trim());
        }
        if (StringUtils.hasText(startDate)) {
            wrapper.ge(SampleRecord::getSampleDate, startDate);
        }
        if (StringUtils.hasText(endDate)) {
            wrapper.le(SampleRecord::getSampleDate, endDate + " 23:59:59");
        }
        if (windowId != null) {
            wrapper.eq(SampleRecord::getWindowId, windowId);
        }
        if (mealTimeId != null) {
            wrapper.eq(SampleRecord::getMealTimeId, mealTimeId);
        }
        if (StringUtils.hasText(status)) {
            wrapper.eq(SampleRecord::getStatus, status);
        }
        wrapper.orderByDesc(SampleRecord::getCreateTime);
        return this.page(page, wrapper);
    }

    @Override
    public SampleRecord getSampleBySampleNo(String sampleNo) {
        LambdaQueryWrapper<SampleRecord> wrapper = new LambdaQueryWrapper<SampleRecord>();
        wrapper.eq(SampleRecord::getSampleNo, sampleNo);
        return this.getOne(wrapper);
    }

    @Override
    public Map<String, Object> getStatistics(String startDate) {
        Map<String, Object> statistics = new HashMap<String, Object>();

        List<Map<String, Object>> countByDate = baseMapper.countByDate(startDate);
        statistics.put("countByDate", countByDate);

        List<Map<String, Object>> countByCategory = baseMapper.countByCategory(startDate);
        statistics.put("countByCategory", countByCategory);

        List<Map<String, Object>> countByWindow = baseMapper.countByWindow(startDate);
        statistics.put("countByWindow", countByWindow);

        LambdaQueryWrapper<SampleRecord> totalWrapper = new LambdaQueryWrapper<SampleRecord>();
        if (StringUtils.hasText(startDate)) {
            totalWrapper.ge(SampleRecord::getSampleDate, startDate);
        }
        statistics.put("total", this.count(totalWrapper));
        statistics.put("totalSamples", statistics.get("total"));

        Date now = new Date();
        Date todayStart = startOfDay(now);
        Date todayEnd = endOfDay(now);

        LambdaQueryWrapper<SampleRecord> todayWrapper = new LambdaQueryWrapper<SampleRecord>();
        todayWrapper.between(SampleRecord::getSampleDate, todayStart, todayEnd);
        statistics.put("todayCount", this.count(todayWrapper));

        Calendar cal = Calendar.getInstance();
        cal.setTime(now);
        cal.add(Calendar.HOUR_OF_DAY, EXPIRING_WINDOW_HOURS);
        Date next24h = cal.getTime();

        LambdaQueryWrapper<SampleRecord> expiringWrapper = new LambdaQueryWrapper<SampleRecord>();
        expiringWrapper.in(SampleRecord::getStatus, Arrays.asList("NORMAL", "ABNORMAL"))
                .le(SampleRecord::getExpireTime, next24h)
                .gt(SampleRecord::getExpireTime, now);
        statistics.put("expiringCount", this.count(expiringWrapper));

        LambdaQueryWrapper<SampleRecord> expiredWrapper = new LambdaQueryWrapper<SampleRecord>();
        expiredWrapper.ne(SampleRecord::getStatus, "DESTROYED")
                .isNotNull(SampleRecord::getExpireTime)
                .le(SampleRecord::getExpireTime, now);
        statistics.put("expiredCount", this.count(expiredWrapper));

        LambdaQueryWrapper<SampleRecord> abnormalWrapper = new LambdaQueryWrapper<SampleRecord>();
        abnormalWrapper.eq(SampleRecord::getStatus, "ABNORMAL")
                .or()
                .eq(SampleRecord::getStatus, "NORMAL")
                .eq(SampleRecord::getLocationValid, 0);
        statistics.put("abnormalCount", this.count(abnormalWrapper));

        List<CanteenWindow> activeWindows = canteenWindowMapper.selectList(
                new LambdaQueryWrapper<CanteenWindow>().eq(CanteenWindow::getStatus, 1)
        );
        long totalWindows = activeWindows.size();
        List<SampleRecord> todayWindowSamples = this.list(
                new LambdaQueryWrapper<SampleRecord>()
                        .between(SampleRecord::getSampleDate, todayStart, todayEnd)
                        .isNotNull(SampleRecord::getWindowId)
                        .ne(SampleRecord::getStatus, "DESTROYED")
                        .select(SampleRecord::getWindowId)
        );
        Map<Long, Long> sampleCountByWindow = todayWindowSamples.stream()
                .filter(item -> item.getWindowId() != null)
                .collect(Collectors.groupingBy(SampleRecord::getWindowId, Collectors.counting()));
        long coveredWindowCount = sampleCountByWindow.size();
        double coverageRate = totalWindows > 0 ? (coveredWindowCount * 100.0 / totalWindows) : 0;
        statistics.put("coverageRate", Math.round(coverageRate * 10) / 10.0);
        statistics.put("coveredWindowCount", coveredWindowCount);
        statistics.put("totalWindowCount", totalWindows);
        Map<String, Map<String, Object>> windowStats = new HashMap<String, Map<String, Object>>();
        for (CanteenWindow window : activeWindows) {
            long sampleCount = sampleCountByWindow.getOrDefault(window.getId(), 0L);
            Map<String, Object> item = new HashMap<String, Object>();
            item.put("count", sampleCount);
            item.put("sampleCount", sampleCount);
            item.put("coverageRate", sampleCount > 0 ? 1 : 0);
            windowStats.put(String.valueOf(window.getId()), item);
        }
        statistics.put("windowStats", windowStats);
        statistics.put("windows", windowStats);

        Map<String, Object> timeoutOverview = getTimeoutOverview(null);
        statistics.put("timeoutPendingCount", timeoutOverview.get("overdueCount"));

        return statistics;
    }

    @Override
    public Map<String, Object> getTimeoutOverview(Long staffId) {
        Date now = new Date();
        Calendar calendar = Calendar.getInstance();
        calendar.setTime(now);
        calendar.add(Calendar.HOUR_OF_DAY, EXPIRING_WINDOW_HOURS);
        Date next24h = calendar.getTime();

        LambdaQueryWrapper<SampleRecord> expiringWrapper = new LambdaQueryWrapper<SampleRecord>();
        expiringWrapper.in(SampleRecord::getStatus, Arrays.asList("NORMAL", "ABNORMAL"))
                .isNotNull(SampleRecord::getExpireTime)
                .gt(SampleRecord::getExpireTime, now)
                .le(SampleRecord::getExpireTime, next24h);
        if (staffId != null) {
            expiringWrapper.eq(SampleRecord::getStaffId, staffId);
        }
        expiringWrapper.orderByAsc(SampleRecord::getExpireTime);

        LambdaQueryWrapper<SampleRecord> overdueWrapper = new LambdaQueryWrapper<SampleRecord>();
        overdueWrapper.ne(SampleRecord::getStatus, "DESTROYED")
                .isNotNull(SampleRecord::getExpireTime)
                .le(SampleRecord::getExpireTime, now);
        if (staffId != null) {
            overdueWrapper.eq(SampleRecord::getStaffId, staffId);
        }
        overdueWrapper.orderByAsc(SampleRecord::getExpireTime);

        List<Map<String, Object>> expiringList = buildTimeoutList(this.list(expiringWrapper), now);
        List<Map<String, Object>> overdueList = buildTimeoutList(this.list(overdueWrapper), now);

        Map<String, Object> result = new HashMap<String, Object>();
        result.put("expiringCount", expiringList.size());
        result.put("overdueCount", overdueList.size());
        result.put("expiringRecords", expiringList);
        result.put("overdueRecords", overdueList);
        return result;
    }

    private DishProductionRecord resolveProductionRecord(SampleRecord sampleRecord) {
        if (sampleRecord.getProductionRecordId() != null) {
            DishProductionRecord record = dishProductionRecordMapper.selectById(sampleRecord.getProductionRecordId());
            if (record != null) {
                return record;
            }
        }
        if (StringUtils.hasText(sampleRecord.getFinishedBatchNo())) {
            LambdaQueryWrapper<DishProductionRecord> wrapper = new LambdaQueryWrapper<DishProductionRecord>();
            wrapper.eq(DishProductionRecord::getFinishedBatchNo, sampleRecord.getFinishedBatchNo()).last("LIMIT 1");
            return dishProductionRecordMapper.selectOne(wrapper);
        }
        return null;
    }

    private void fillTraceabilityFields(SampleRecord sampleRecord, DishProductionRecord productionRecord) {
        sampleRecord.setProductionRecordId(productionRecord.getId());
        sampleRecord.setFinishedBatchNo(productionRecord.getFinishedBatchNo());
        sampleRecord.setDishId(productionRecord.getDishId());
        sampleRecord.setDishName(productionRecord.getDishName());
        sampleRecord.setWindowId(productionRecord.getWindowId());
        sampleRecord.setWindowName(productionRecord.getWindowName());

        LambdaQueryWrapper<DishProductionIngredient> wrapper = new LambdaQueryWrapper<DishProductionIngredient>();
        wrapper.eq(DishProductionIngredient::getProductionRecordId, productionRecord.getId())
                .orderByAsc(DishProductionIngredient::getId);
        List<DishProductionIngredient> ingredients = dishProductionIngredientMapper.selectList(wrapper);
        if (ingredients == null || ingredients.isEmpty()) {
            throw new RuntimeException("制作记录缺少原料批次明细，无法绑定留样");
        }
        Set<String> batchNos = new LinkedHashSet<String>();
        for (DishProductionIngredient ingredient : ingredients) {
            if (StringUtils.hasText(ingredient.getBatchNo())) {
                batchNos.add(ingredient.getBatchNo().trim());
            }
        }
        if (batchNos.isEmpty()) {
            throw new RuntimeException("制作记录缺少原料批次号，无法绑定留样");
        }
        sampleRecord.setBatchNo(buildBatchNoSnapshot(batchNos));
    }

    private String buildBatchNoSnapshot(Set<String> batchNos) {
        if (batchNos == null || batchNos.isEmpty()) {
            return null;
        }
        StringBuilder builder = new StringBuilder();
        int total = batchNos.size();
        int index = 0;
        for (String batchNo : batchNos) {
            index++;
            if (!StringUtils.hasText(batchNo)) {
                continue;
            }
            String normalized = batchNo.trim();
            String segment = builder.length() == 0 ? normalized : "," + normalized;
            if (builder.length() + segment.length() > SAMPLE_BATCH_NO_MAX_LEN) {
                int remaining = total - index + 1;
                appendOmittedSuffix(builder, remaining);
                break;
            }
            builder.append(segment);
        }
        return builder.toString();
    }

    private void appendOmittedSuffix(StringBuilder builder, int remaining) {
        if (remaining <= 0) {
            return;
        }
        String suffix = ",...(+" + remaining + ")";
        if (builder.length() + suffix.length() <= SAMPLE_BATCH_NO_MAX_LEN) {
            builder.append(suffix);
            return;
        }
        int keepLen = SAMPLE_BATCH_NO_MAX_LEN - suffix.length();
        if (keepLen <= 0) {
            builder.setLength(0);
            return;
        }
        builder.setLength(Math.min(builder.length(), keepLen));
        builder.append(suffix);
    }

    private void ensureProductionRecordNotSampled(Long productionRecordId) {
        if (productionRecordId == null) {
            return;
        }
        LambdaQueryWrapper<SampleRecord> wrapper = new LambdaQueryWrapper<SampleRecord>();
        wrapper.eq(SampleRecord::getProductionRecordId, productionRecordId).last("LIMIT 1");
        SampleRecord exists = this.getOne(wrapper);
        if (exists != null) {
            throw new RuntimeException("该制作记录已绑定留样编号: " + exists.getSampleNo());
        }
    }

    private List<Map<String, Object>> buildTimeoutList(List<SampleRecord> records, Date now) {
        if (records == null || records.isEmpty()) {
            return Collections.emptyList();
        }
        List<Map<String, Object>> result = new ArrayList<Map<String, Object>>();
        for (SampleRecord record : records) {
            Map<String, Object> item = new HashMap<String, Object>();
            item.put("id", record.getId());
            item.put("sampleNo", record.getSampleNo());
            item.put("dishName", record.getDishName());
            item.put("windowName", record.getWindowName());
            item.put("status", record.getStatus());
            item.put("expireTime", record.getExpireTime());
            item.put("finishedBatchNo", record.getFinishedBatchNo());
            item.put("productionRecordId", record.getProductionRecordId());
            long diffMillis = record.getExpireTime() == null ? 0 : record.getExpireTime().getTime() - now.getTime();
            item.put("remainingMinutes", diffMillis / 60000);
            item.put("overdueMinutes", diffMillis < 0 ? Math.abs(diffMillis) / 60000 : 0);
            result.add(item);
        }
        return result;
    }

    private String generateSampleNo() {
        SimpleDateFormat sdf = new SimpleDateFormat("yyyyMMddHHmmss");
        String dateStr = sdf.format(new Date());
        int random = (int) (Math.random() * 9000) + 1000;
        return "LY" + dateStr + random;
    }

    private Date startOfDay(Date date) {
        Calendar calendar = Calendar.getInstance();
        calendar.setTime(date);
        calendar.set(Calendar.HOUR_OF_DAY, 0);
        calendar.set(Calendar.MINUTE, 0);
        calendar.set(Calendar.SECOND, 0);
        calendar.set(Calendar.MILLISECOND, 0);
        return calendar.getTime();
    }

    private Date endOfDay(Date date) {
        Calendar calendar = Calendar.getInstance();
        calendar.setTime(date);
        calendar.set(Calendar.HOUR_OF_DAY, 23);
        calendar.set(Calendar.MINUTE, 59);
        calendar.set(Calendar.SECOND, 59);
        calendar.set(Calendar.MILLISECOND, 999);
        return calendar.getTime();
    }

    private SampleRule getSampleRule(Long ruleId) {
        if (ruleId != null) {
            SampleRule rule = sampleRuleMapper.selectById(ruleId);
            if (rule != null && Integer.valueOf(1).equals(rule.getStatus())) {
                return rule;
            }
        }
        LambdaQueryWrapper<SampleRule> wrapper = new LambdaQueryWrapper<SampleRule>();
        wrapper.eq(SampleRule::getIsDefault, 1);
        wrapper.eq(SampleRule::getStatus, 1);
        wrapper.last("LIMIT 1");
        return sampleRuleMapper.selectOne(wrapper);
    }

    private void validateByRule(SampleRecord sampleRecord, SampleRule rule) {
        if (sampleRecord.getWeight() == null) {
            throw new RuntimeException("请输入留样重量");
        }
        if (rule.getMinWeight() != null && sampleRecord.getWeight().compareTo(rule.getMinWeight()) < 0) {
            throw new RuntimeException("留样重量不能低于 " + formatNumber(rule.getMinWeight()) + "g");
        }
        if (sampleRecord.getTemperature() == null) {
            throw new RuntimeException("请输入留样温度");
        }
        if (rule.getTemperatureMin() != null && sampleRecord.getTemperature().compareTo(rule.getTemperatureMin()) < 0) {
            throw new RuntimeException("留样温度不能低于 " + formatNumber(rule.getTemperatureMin()) + "℃");
        }
        if (rule.getTemperatureMax() != null && sampleRecord.getTemperature().compareTo(rule.getTemperatureMax()) > 0) {
            throw new RuntimeException("留样温度不能高于 " + formatNumber(rule.getTemperatureMax()) + "℃");
        }
    }

    private String formatNumber(BigDecimal value) {
        return value.stripTrailingZeros().toPlainString();
    }

    private boolean validateLocation(BigDecimal longitude, BigDecimal latitude,
                                     Long windowId, Integer fenceRadius) {
        CanteenWindow window = canteenWindowMapper.selectById(windowId);
        if (window == null || window.getLongitude() == null || window.getLatitude() == null) {
            return true;
        }

        double distance = haversineDistance(
                latitude.doubleValue(),
                longitude.doubleValue(),
                window.getLatitude().doubleValue(),
                window.getLongitude().doubleValue()
        );

        int radius = fenceRadius != null ? fenceRadius : 200;
        return distance <= radius;
    }

    private double haversineDistance(double lat1, double lon1, double lat2, double lon2) {
        double dLat = Math.toRadians(lat2 - lat1);
        double dLon = Math.toRadians(lon2 - lon1);
        double a = Math.sin(dLat / 2) * Math.sin(dLat / 2)
                + Math.cos(Math.toRadians(lat1)) * Math.cos(Math.toRadians(lat2))
                * Math.sin(dLon / 2) * Math.sin(dLon / 2);
        double c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
        return EARTH_RADIUS * c;
    }
}
