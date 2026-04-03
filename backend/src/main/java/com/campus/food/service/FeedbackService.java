package com.campus.food.service;

import com.baomidou.mybatisplus.extension.service.IService;
import com.campus.food.entity.Feedback;

public interface FeedbackService extends IService<Feedback> {

    /**
     * 创建反馈
     * @param feedback 反馈信息
     * @return 创建后的反馈
     */
    Feedback createFeedback(Feedback feedback);

    /**
     * 更新反馈状态
     * @param id 反馈ID
     * @param status 新状态
     * @param reply 回复内容
     * @param handlerId 处理人ID
     * @return 更新后的反馈
     */
    Feedback updateStatus(Long id, String status, String reply, Long handlerId);
}
