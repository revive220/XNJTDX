package com.campus.food.controller;

import com.campus.food.service.TraceabilityService;
import com.campus.food.vo.Result;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

@RestController
@RequestMapping("/trace")
public class TraceabilityController {

    @Autowired
    private TraceabilityService traceabilityService;

    @GetMapping("/query")
    public Result<Map<String, Object>> query(
            @RequestParam(required = false) String type,
            @RequestParam String keyword) {
        return Result.success(traceabilityService.trace(type, keyword));
    }
}
