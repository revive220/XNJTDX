package com.campus.food.config;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.baomidou.mybatisplus.core.conditions.update.LambdaUpdateWrapper;
import com.campus.food.entity.Batch;
import com.campus.food.entity.SampleRecord;
import com.campus.food.mapper.BatchMapper;
import com.campus.food.service.SampleRecordService;
import com.campus.food.service.SystemAlertService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import java.util.Date;
import java.util.List;

@Component
public class SampleExpireTask {

    @Autowired
    private SampleRecordService sampleRecordService;

    @Autowired
    private SystemAlertService systemAlertService;

    @Autowired
    private BatchMapper batchMapper;

    @Scheduled(cron = "0 0 * * * ?")
    public void checkExpiredSamples() {
        LambdaUpdateWrapper<SampleRecord> wrapper = new LambdaUpdateWrapper<SampleRecord>();
        wrapper.eq(SampleRecord::getStatus, "NORMAL")
                .le(SampleRecord::getExpireTime, new Date())
                .isNotNull(SampleRecord::getExpireTime)
                .set(SampleRecord::getStatus, "EXPIRED");
        sampleRecordService.update(wrapper);
        systemAlertService.refreshAlerts();
    }

    @Scheduled(cron = "0 0 2 * * ?")
    public void checkAbnormalSamples() {
        LambdaQueryWrapper<SampleRecord> wrapper = new LambdaQueryWrapper<SampleRecord>();
        wrapper.eq(SampleRecord::getStatus, "NORMAL")
                .eq(SampleRecord::getLocationValid, 0);
        List<SampleRecord> abnormalRecords = sampleRecordService.list(wrapper);
        for (SampleRecord record : abnormalRecords) {
            record.setStatus("ABNORMAL");
            record.setRemark((record.getRemark() != null ? record.getRemark() + "; " : "") + "LBS校验未通过-自动标记异常");
            sampleRecordService.updateById(record);
        }
        systemAlertService.refreshAlerts();
    }

    @Scheduled(cron = "0 0 0 * * ?")
    public void checkExpiredBatches() {
        LambdaUpdateWrapper<Batch> wrapper = new LambdaUpdateWrapper<Batch>();
        wrapper.eq(Batch::getStatus, 1)
                .isNotNull(Batch::getExpiryDate)
                .lt(Batch::getExpiryDate, new Date())
                .set(Batch::getStatus, 0);
        batchMapper.update(null, wrapper);
    }
}
