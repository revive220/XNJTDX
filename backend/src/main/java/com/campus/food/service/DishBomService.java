package com.campus.food.service;

import com.baomidou.mybatisplus.core.metadata.IPage;
import com.baomidou.mybatisplus.extension.service.IService;
import com.campus.food.dto.DishBomDTO;
import com.campus.food.entity.DishBom;

import java.util.List;

public interface DishBomService extends IService<DishBom> {

    IPage<DishBom> pageList(Integer pageNum, Integer pageSize, String keyword, Long dishId, Integer status);

    List<DishBom> listByDish(Long dishId, Integer status);

    DishBomDTO getDetail(Long id);

    DishBomDTO saveBom(DishBomDTO dto);

    DishBomDTO updateBom(DishBomDTO dto);

    void deleteBom(Long id);

    DishBomDTO setDefault(Long id);
}

