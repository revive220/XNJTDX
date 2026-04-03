package com.campus.food.mapper;

import com.baomidou.mybatisplus.core.mapper.BaseMapper;
import com.campus.food.entity.SampleRecord;
import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Param;

import java.util.List;
import java.util.Map;

@Mapper
public interface SampleRecordMapper extends BaseMapper<SampleRecord> {

    List<Map<String, Object>> countByDate(@Param("startDate") String startDate);

    List<Map<String, Object>> countByCategory(@Param("startDate") String startDate);

    List<Map<String, Object>> countByWindow(@Param("startDate") String startDate);
}
