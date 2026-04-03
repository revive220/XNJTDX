package com.campus.food.controller;

import com.baomidou.mybatisplus.core.metadata.IPage;
import com.campus.food.dto.DishBomDTO;
import com.campus.food.entity.DishBom;
import com.campus.food.service.DishBomService;
import com.campus.food.vo.Result;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/bom")
public class DishBomController {

    @Autowired
    private DishBomService dishBomService;

    @GetMapping("/list")
    public Result<IPage<DishBom>> list(
            @RequestParam(defaultValue = "1") Integer pageNum,
            @RequestParam(defaultValue = "10") Integer pageSize,
            @RequestParam(required = false) String keyword,
            @RequestParam(required = false) Long dishId,
            @RequestParam(required = false) Integer status) {
        return Result.success(dishBomService.pageList(pageNum, pageSize, keyword, dishId, status));
    }

    @GetMapping("/all")
    public Result<List<DishBom>> all(
            @RequestParam(required = false) Long dishId,
            @RequestParam(required = false) Integer status) {
        return Result.success(dishBomService.listByDish(dishId, status));
    }

    @GetMapping("/{id}")
    public Result<DishBomDTO> detail(@PathVariable Long id) {
        return Result.success(dishBomService.getDetail(id));
    }

    @PostMapping
    public Result<DishBomDTO> save(@RequestBody DishBomDTO dto) {
        return Result.success(dishBomService.saveBom(dto));
    }

    @PutMapping
    public Result<DishBomDTO> update(@RequestBody DishBomDTO dto) {
        return Result.success(dishBomService.updateBom(dto));
    }

    @PutMapping("/{id}/default")
    public Result<DishBomDTO> setDefault(@PathVariable Long id) {
        return Result.success(dishBomService.setDefault(id));
    }

    @DeleteMapping("/{id}")
    public Result<?> delete(@PathVariable Long id) {
        dishBomService.deleteBom(id);
        return Result.success();
    }
}

