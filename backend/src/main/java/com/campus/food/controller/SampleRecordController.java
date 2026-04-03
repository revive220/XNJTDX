package com.campus.food.controller;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.baomidou.mybatisplus.core.metadata.IPage;
import com.campus.food.dto.SampleQueryDTO;
import com.campus.food.entity.SampleRecord;
import com.campus.food.entity.SysUser;
import com.campus.food.service.SampleRecordService;
import com.campus.food.service.SysUserService;
import com.campus.food.util.QrCodeUtil;
import com.campus.food.util.UploadStorageUtil;
import com.campus.food.vo.Result;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.util.StringUtils;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.math.BigDecimal;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.ArrayList;
import java.util.Calendar;
import java.util.Collection;
import java.util.Date;
import java.util.List;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/sample")
public class SampleRecordController {

    @Autowired
    private SampleRecordService sampleRecordService;

    @Autowired
    private SysUserService sysUserService;

    @Value("${upload.path}")
    private String uploadPath;

    @Value("${server.servlet.context-path:}")
    private String contextPath;

    @Value("${upload.qrcode-path}")
    private String qrcodePath;

    @PostMapping("/create")
    public Result<SampleRecord> createSample(
            @RequestParam("photo") MultipartFile photo,
            @RequestParam("windowId") Long windowId,
            @RequestParam(value = "windowName", required = false) String windowName,
            @RequestParam("mealTimeId") Long mealTimeId,
            @RequestParam(value = "mealTimeName", required = false) String mealTimeName,
            @RequestParam("dishId") Long dishId,
            @RequestParam("dishName") String dishName,
            @RequestParam("weight") String weight,
            @RequestParam("temperature") String temperature,
            @RequestParam(value = "batchNo", required = false) String batchNo,
            @RequestParam(value = "productionRecordId", required = false) String productionRecordId,
            @RequestParam(value = "finishedBatchNo", required = false) String finishedBatchNo,
            @RequestParam(value = "ruleId", required = false) String ruleId,
            @RequestParam(value = "remark", required = false) String remark,
            @RequestParam(value = "latitude", required = false) String latitude,
            @RequestParam(value = "longitude", required = false) String longitude) {

        Long userId = (Long) SecurityContextHolder.getContext().getAuthentication().getPrincipal();
        SysUser currentUser = sysUserService.getById(userId);

        String imageUrl = "";
        try {
            imageUrl = UploadStorageUtil.store(photo, uploadPath, contextPath);
        } catch (Exception e) {
            // Photo save failure is non-critical.
        }

        SampleRecord record = new SampleRecord();
        record.setStaffId(userId);
        record.setStaffName(resolveDisplayName(currentUser));
        record.setWindowId(windowId);
        record.setWindowName(windowName);
        record.setMealTimeId(mealTimeId);
        record.setMealTimeName(mealTimeName);
        record.setDishId(dishId);
        record.setDishName(dishName);
        record.setBatchNo(StringUtils.hasText(batchNo) ? batchNo.trim() : null);
        record.setProductionRecordId(parseOptionalLong(productionRecordId, "productionRecordId"));
        record.setFinishedBatchNo(StringUtils.hasText(finishedBatchNo) ? finishedBatchNo.trim() : null);
        record.setRuleId(parseOptionalLong(ruleId, "ruleId"));
        record.setWeight(new BigDecimal(weight));
        record.setTemperature(new BigDecimal(temperature));
        record.setImageUrl(imageUrl);
        record.setRemark(remark);
        if (StringUtils.hasText(latitude)) {
            record.setLatitude(new BigDecimal(latitude));
        }
        if (StringUtils.hasText(longitude)) {
            record.setLongitude(new BigDecimal(longitude));
        }

        SampleRecord created = sampleRecordService.createSample(record);

        try {
            created.setQrCode(resolveQrCodeUrl(created.getSampleNo()));
            sampleRecordService.updateById(created);
        } catch (Exception e) {
            // QR generation failure is non-critical.
        }

        created.setStaffName(resolveDisplayName(currentUser));
        fillStaffNames(created);
        return Result.success(created);
    }

    @GetMapping("/list")
    public Result<IPage<SampleRecord>> list(SampleQueryDTO queryDTO) {
        IPage<SampleRecord> page = sampleRecordService.querySamples(
                queryDTO.getPageNum(), queryDTO.getPageSize(),
                queryDTO.getSampleNo(), queryDTO.getStartDate(), queryDTO.getEndDate(),
                queryDTO.getWindowId(), queryDTO.getMealTimeId(), queryDTO.getStatus(), queryDTO.getStaffId());
        fillStaffNames(page.getRecords());
        return Result.success(page);
    }

    @GetMapping("/detail/{id}")
    public Result<SampleRecord> detail(@PathVariable Long id) {
        SampleRecord record = sampleRecordService.getById(id);
        if (record == null) {
            throw new RuntimeException("留样记录不存在");
        }
        fillStaffNames(record);
        fillQrCode(record);
        return Result.success(record);
    }

    @GetMapping("/queryByNo")
    public Result<SampleRecord> queryByNo(@RequestParam String sampleNo) {
        SampleRecord record = sampleRecordService.getSampleBySampleNo(sampleNo);
        fillStaffNames(record);
        fillQrCode(record);
        return Result.success(record);
    }

    @GetMapping("/statistics")
    public Result<java.util.Map<String, Object>> statistics(@RequestParam(defaultValue = "") String startDate) {
        return Result.success(sampleRecordService.getStatistics(startDate));
    }

    @GetMapping("/qrcode/{sampleNo}")
    public Result<String> getQrCodeBase64(@PathVariable String sampleNo) {
        return Result.success(resolveQrCodeUrl(sampleNo));
    }

    @GetMapping("/my")
    public Result<IPage<SampleRecord>> myRecords(SampleQueryDTO queryDTO) {
        Long userId = (Long) SecurityContextHolder.getContext().getAuthentication().getPrincipal();
        IPage<SampleRecord> page = sampleRecordService.querySamples(
                queryDTO.getPageNum(), queryDTO.getPageSize(),
                queryDTO.getSampleNo(), queryDTO.getStartDate(), queryDTO.getEndDate(),
                queryDTO.getWindowId(), queryDTO.getMealTimeId(), queryDTO.getStatus(), userId);
        fillStaffNames(page.getRecords());
        return Result.success(page);
    }

    @GetMapping("/expiring")
    public Result<List<SampleRecord>> expiringRecords() {
        Long userId = (Long) SecurityContextHolder.getContext().getAuthentication().getPrincipal();
        Date now = new Date();
        Calendar cal = Calendar.getInstance();
        cal.setTime(now);
        cal.add(Calendar.HOUR_OF_DAY, 24);
        Date next24h = cal.getTime();

        LambdaQueryWrapper<SampleRecord> wrapper = new LambdaQueryWrapper<>();
        wrapper.eq(SampleRecord::getStatus, "NORMAL")
                .eq(SampleRecord::getStaffId, userId)
                .le(SampleRecord::getExpireTime, next24h)
                .gt(SampleRecord::getExpireTime, now)
                .orderByAsc(SampleRecord::getExpireTime);
        List<SampleRecord> records = sampleRecordService.list(wrapper);
        fillStaffNames(records);
        return Result.success(records);
    }

    @GetMapping("/recent")
    public Result<List<SampleRecord>> recentRecords(@RequestParam(defaultValue = "5") Integer limit) {
        LambdaQueryWrapper<SampleRecord> wrapper = new LambdaQueryWrapper<>();
        wrapper.orderByDesc(SampleRecord::getCreateTime).last("LIMIT " + limit);
        List<SampleRecord> records = sampleRecordService.list(wrapper);
        fillStaffNames(records);
        return Result.success(records);
    }

    @GetMapping("/timeout/overview")
    public Result<java.util.Map<String, Object>> timeoutOverview() {
        Long userId = (Long) SecurityContextHolder.getContext().getAuthentication().getPrincipal();
        return Result.success(sampleRecordService.getTimeoutOverview(userId));
    }

    private void fillStaffNames(SampleRecord record) {
        if (record == null) {
            return;
        }
        List<SampleRecord> records = new ArrayList<>();
        records.add(record);
        fillStaffNames(records);
    }

    private void fillStaffNames(Collection<SampleRecord> records) {
        if (records == null || records.isEmpty()) {
            return;
        }
        List<Long> staffIds = records.stream()
                .filter(item -> item != null && !StringUtils.hasText(item.getStaffName()) && item.getStaffId() != null)
                .map(SampleRecord::getStaffId)
                .distinct()
                .collect(Collectors.toList());
        if (staffIds.isEmpty()) {
            return;
        }
        List<SysUser> staffList = sysUserService.listByIds(staffIds);
        java.util.Map<Long, String> nameMap = staffList.stream()
                .collect(Collectors.toMap(SysUser::getId, this::resolveDisplayName));
        for (SampleRecord record : records) {
            if (record != null && !StringUtils.hasText(record.getStaffName()) && record.getStaffId() != null) {
                record.setStaffName(nameMap.get(record.getStaffId()));
            }
        }
    }

    private void fillQrCode(SampleRecord record) {
        if (record == null || !StringUtils.hasText(record.getSampleNo())) {
            return;
        }
        try {
            if (!StringUtils.hasText(record.getQrCode()) || record.getQrCode().startsWith("data:")) {
                record.setQrCode(resolveQrCodeUrl(record.getSampleNo()));
            }
        } catch (Exception ignored) {
            // QR generation failure is non-critical for detail rendering.
        }
    }

    private String resolveQrCodeUrl(String sampleNo) {
        if (!StringUtils.hasText(sampleNo)) {
            return null;
        }
        try {
            Path qrRoot = resolveQrCodeRoot();
            Files.createDirectories(qrRoot);
            Path qrFile = qrRoot.resolve(sampleNo + ".png").normalize().toAbsolutePath();
            if (!Files.exists(qrFile)) {
                QrCodeUtil.saveQrCode("SAMPLE:" + sampleNo, qrFile.toString());
            }
            return normalizeContextPath() + "/upload/qrcode/" + sampleNo + ".png";
        } catch (Exception e) {
            String base64 = QrCodeUtil.generateQrCodeBase64("SAMPLE:" + sampleNo);
            return "data:image/png;base64," + base64;
        }
    }

    private Path resolveQrCodeRoot() {
        Path configured = Paths.get(StringUtils.hasText(qrcodePath) ? qrcodePath : "./uploads/qrcode/");
        if (!configured.isAbsolute()) {
            configured = Paths.get(System.getProperty("user.dir")).resolve(configured);
        }
        return configured.normalize().toAbsolutePath();
    }

    private String normalizeContextPath() {
        if (!StringUtils.hasText(contextPath) || "/".equals(contextPath.trim())) {
            return "";
        }
        String value = contextPath.trim();
        if (!value.startsWith("/")) {
            value = "/" + value;
        }
        if (value.endsWith("/")) {
            value = value.substring(0, value.length() - 1);
        }
        return value;
    }

    private String resolveDisplayName(SysUser user) {
        if (user == null) {
            return null;
        }
        return StringUtils.hasText(user.getRealName()) ? user.getRealName() : user.getUsername();
    }

    private Long parseOptionalLong(String rawValue, String fieldName) {
        if (!StringUtils.hasText(rawValue)) {
            return null;
        }
        try {
            return Long.valueOf(rawValue.trim());
        } catch (NumberFormatException e) {
            throw new RuntimeException(fieldName + "格式不正确");
        }
    }
}
