package com.campus.food.service;

import java.util.Map;

public interface TraceabilityService {

    Map<String, Object> trace(String type, String keyword);
}
