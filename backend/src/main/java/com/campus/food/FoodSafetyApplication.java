package com.campus.food;

import org.mybatis.spring.annotation.MapperScan;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.scheduling.annotation.EnableScheduling;

@SpringBootApplication
@MapperScan("com.campus.food.mapper")
@EnableScheduling
public class FoodSafetyApplication {
    public static void main(String[] args) {
        SpringApplication.run(FoodSafetyApplication.class, args);
    }
}
