package com.campus.food.service.impl;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.baomidou.mybatisplus.extension.service.impl.ServiceImpl;
import com.campus.food.dto.CanteenRatingDTO;
import com.campus.food.entity.CanteenRating;
import com.campus.food.entity.CanteenWindow;
import com.campus.food.mapper.CanteenRatingMapper;
import com.campus.food.mapper.CanteenWindowMapper;
import com.campus.food.service.CanteenRatingService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;

@Service
public class CanteenRatingServiceImpl extends ServiceImpl<CanteenRatingMapper, CanteenRating> implements CanteenRatingService {

    @Autowired
    private CanteenWindowMapper canteenWindowMapper;

    @Override
    public CanteenRating saveOrUpdateRating(Long userId, String userName, CanteenRatingDTO dto) {
        String canteenName = dto.getCanteenName() == null ? "" : dto.getCanteenName().trim();
        if (!StringUtils.hasText(canteenName)) {
            throw new RuntimeException("请选择食堂");
        }
        if (dto.getScore() == null || dto.getScore() < 1 || dto.getScore() > 5) {
            throw new RuntimeException("评分必须在1到5分之间");
        }
        if (!getActiveCanteenNames().contains(canteenName)) {
            throw new RuntimeException("食堂不存在或已停用");
        }

        LambdaQueryWrapper<CanteenRating> wrapper = new LambdaQueryWrapper<>();
        wrapper.eq(CanteenRating::getUserId, userId).eq(CanteenRating::getCanteenName, canteenName).last("LIMIT 1");
        CanteenRating rating = this.getOne(wrapper);
        if (rating == null) {
            rating = new CanteenRating();
            rating.setUserId(userId);
            rating.setCanteenName(canteenName);
        }
        rating.setUserName(StringUtils.hasText(userName) ? userName : "用户");
        rating.setScore(dto.getScore());
        rating.setContent(StringUtils.hasText(dto.getContent()) ? dto.getContent().trim() : null);
        this.saveOrUpdate(rating);
        return rating;
    }

    @Override
    public List<Map<String, Object>> getRatingSummary(Long userId) {
        Set<String> canteenNames = getActiveCanteenNames();
        List<Map<String, Object>> summaryList = new ArrayList<>();
        if (canteenNames.isEmpty()) {
            return summaryList;
        }

        List<CanteenRating> allRatings = this.list(new LambdaQueryWrapper<CanteenRating>()
                .in(CanteenRating::getCanteenName, canteenNames)
                .orderByDesc(CanteenRating::getUpdateTime));
        Map<String, List<CanteenRating>> ratingsByCanteen = allRatings.stream()
                .collect(Collectors.groupingBy(CanteenRating::getCanteenName, LinkedHashMap::new, Collectors.toList()));

        for (String canteenName : canteenNames) {
            List<CanteenRating> canteenRatings = ratingsByCanteen.getOrDefault(canteenName, new ArrayList<CanteenRating>());
            BigDecimal avgScore = canteenRatings.isEmpty()
                    ? BigDecimal.ZERO
                    : BigDecimal.valueOf(canteenRatings.stream().mapToInt(CanteenRating::getScore).average().orElse(0))
                    .setScale(1, RoundingMode.HALF_UP);
            CanteenRating myRating = null;
            for (CanteenRating item : canteenRatings) {
                if (item.getUserId() != null && item.getUserId().equals(userId)) {
                    myRating = item;
                    break;
                }
            }

            Map<String, Object> summary = new LinkedHashMap<>();
            summary.put("canteenName", canteenName);
            summary.put("avgScore", avgScore.doubleValue());
            summary.put("ratingCount", canteenRatings.size());
            summary.put("myScore", myRating != null ? myRating.getScore() : null);
            summary.put("myContent", myRating != null ? myRating.getContent() : null);
            summary.put("myUpdatedTime", myRating != null ? myRating.getUpdateTime() : null);
            summaryList.add(summary);
        }
        return summaryList;
    }

    private Set<String> getActiveCanteenNames() {
        List<CanteenWindow> windows = canteenWindowMapper.selectList(
                new LambdaQueryWrapper<CanteenWindow>()
                        .eq(CanteenWindow::getStatus, 1)
                        .orderByAsc(CanteenWindow::getCanteenName)
                        .orderByAsc(CanteenWindow::getId)
        );
        LinkedHashSet<String> names = new LinkedHashSet<>();
        for (CanteenWindow window : windows) {
            String canteenName = StringUtils.hasText(window.getCanteenName()) ? window.getCanteenName().trim() : window.getName();
            if (StringUtils.hasText(canteenName)) {
                names.add(canteenName);
            }
        }
        return names;
    }
}
