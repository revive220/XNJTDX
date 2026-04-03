package com.campus.food.controller;

import com.campus.food.entity.SampleDestroy;
import com.campus.food.entity.SampleRecord;
import com.campus.food.service.SampleDestroyService;
import com.campus.food.service.SampleRecordService;
import com.campus.food.service.SystemAlertService;
import com.campus.food.util.UploadStorageUtil;
import com.campus.food.vo.Result;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.Date;
@RestController
@RequestMapping("/sample/destroy")
public class SampleDestroyController {

    @Autowired
    private SampleDestroyService sampleDestroyService;

    @Autowired
    private SampleRecordService sampleRecordService;

    @Autowired
    private SystemAlertService systemAlertService;

    @Value("${upload.path}")
    private String uploadPath;

    @Value("${server.servlet.context-path:}")
    private String contextPath;

    @PostMapping
    public Result<SampleDestroy> destroy(
            @RequestParam("destroyImage") MultipartFile destroyImage,
            @RequestParam("sampleId") Long sampleId,
            @RequestParam(value = "remark", required = false) String remark) {

        Long userId = (Long) SecurityContextHolder.getContext().getAuthentication().getPrincipal();

        // Save uploaded destroy photo
        String imageUrl = "";
        try {
            imageUrl = UploadStorageUtil.store(destroyImage, uploadPath, contextPath);
        } catch (Exception e) {
            // Photo save failure is non-critical
        }

        // Build and save destroy record
        SampleDestroy destroy = new SampleDestroy();
        destroy.setSampleId(sampleId);
        destroy.setOperatorId(userId);
        destroy.setDestroyTime(new Date());
        destroy.setDestroyImage(imageUrl);
        destroy.setRemark(remark);
        sampleDestroyService.save(destroy);

        // Update sample record status
        SampleRecord record = sampleRecordService.getById(sampleId);
        if (record != null) {
            record.setStatus("DESTROYED");
            sampleRecordService.updateById(record);
        }

        systemAlertService.refreshAlerts();

        return Result.success(destroy);
    }
}
