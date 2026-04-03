package com.campus.food.service;

import com.baomidou.mybatisplus.core.metadata.IPage;
import com.baomidou.mybatisplus.extension.service.IService;
import com.campus.food.entity.SystemAlert;

import java.util.Map;

public interface SystemAlertService extends IService<SystemAlert> {

    void refreshAlerts();

    IPage<SystemAlert> pageList(Integer pageNum, Integer pageSize, String alertType, String status);

    Map<String, Object> getSummary();

    void updateAlertStatus(Long id, String status);
}
