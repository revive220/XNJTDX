package com.campus.food.service;

import com.baomidou.mybatisplus.core.metadata.IPage;
import com.baomidou.mybatisplus.extension.service.IService;
import com.campus.food.entity.SampleRecord;

import java.util.List;
import java.util.Map;

public interface SampleRecordService extends IService<SampleRecord> {

    /**
     * 创建留样记录
     * @param sampleRecord 留样信息
     * @return 创建后的留样记录
     */
    SampleRecord createSample(SampleRecord sampleRecord);

    /**
     * 分页查询留样记录
     * @param pageNum 页码
     * @param pageSize 每页数量
     * @param startDate 开始日期
     * @param endDate 结束日期
     * @param windowId 窗口ID
     * @param status 状态
     * @return 分页结果
     */
    IPage<SampleRecord> querySamples(Integer pageNum, Integer pageSize,
                                     String startDate, String endDate,
                                     Long windowId, String status);

    /**
     * 分页查询留样记录（带员工过滤）
     */
    IPage<SampleRecord> querySamples(Integer pageNum, Integer pageSize,
                                     String startDate, String endDate,
                                     Long windowId, String status, Long staffId);

    IPage<SampleRecord> querySamples(Integer pageNum, Integer pageSize,
                                     String sampleNo, String startDate, String endDate,
                                     Long windowId, Long mealTimeId, String status, Long staffId);

    /**
     * 根据留样编号查询
     * @param sampleNo 留样编号
     * @return 留样记录
     */
    SampleRecord getSampleBySampleNo(String sampleNo);

    /**
     * 获取统计数据
     * @param startDate 开始日期
     * @return 统计数据
     */
    Map<String, Object> getStatistics(String startDate);

    Map<String, Object> getTimeoutOverview(Long staffId);
}
