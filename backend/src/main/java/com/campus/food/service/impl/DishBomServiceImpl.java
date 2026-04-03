package com.campus.food.service.impl;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.baomidou.mybatisplus.core.conditions.update.LambdaUpdateWrapper;
import com.baomidou.mybatisplus.core.metadata.IPage;
import com.baomidou.mybatisplus.extension.plugins.pagination.Page;
import com.baomidou.mybatisplus.extension.service.impl.ServiceImpl;
import com.campus.food.dto.DishBomDTO;
import com.campus.food.entity.Dish;
import com.campus.food.entity.DishBom;
import com.campus.food.entity.DishBomItem;
import com.campus.food.mapper.DishBomItemMapper;
import com.campus.food.mapper.DishBomMapper;
import com.campus.food.mapper.DishMapper;
import com.campus.food.service.DishBomService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import java.math.BigDecimal;
import java.text.SimpleDateFormat;
import java.util.ArrayList;
import java.util.Date;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

@Service
public class DishBomServiceImpl extends ServiceImpl<DishBomMapper, DishBom> implements DishBomService {

    @Autowired
    private DishBomItemMapper dishBomItemMapper;

    @Autowired
    private DishMapper dishMapper;

    @Override
    public IPage<DishBom> pageList(Integer pageNum, Integer pageSize, String keyword, Long dishId, Integer status) {
        Page<DishBom> page = new Page<DishBom>(pageNum, pageSize);
        LambdaQueryWrapper<DishBom> wrapper = new LambdaQueryWrapper<DishBom>();
        if (StringUtils.hasText(keyword)) {
            wrapper.and(query -> query.like(DishBom::getBomNo, keyword.trim())
                    .or().like(DishBom::getBomName, keyword.trim())
                    .or().like(DishBom::getDishName, keyword.trim()));
        }
        if (dishId != null) {
            wrapper.eq(DishBom::getDishId, dishId);
        }
        if (status != null) {
            wrapper.eq(DishBom::getStatus, status);
        }
        wrapper.orderByDesc(DishBom::getIsDefault)
                .orderByDesc(DishBom::getUpdateTime)
                .orderByDesc(DishBom::getId);
        return this.page(page, wrapper);
    }

    @Override
    public List<DishBom> listByDish(Long dishId, Integer status) {
        LambdaQueryWrapper<DishBom> wrapper = new LambdaQueryWrapper<DishBom>();
        if (dishId != null) {
            wrapper.eq(DishBom::getDishId, dishId);
        }
        if (status != null) {
            wrapper.eq(DishBom::getStatus, status);
        }
        wrapper.orderByDesc(DishBom::getIsDefault)
                .orderByDesc(DishBom::getUpdateTime)
                .orderByDesc(DishBom::getId);
        return this.list(wrapper);
    }

    @Override
    public DishBomDTO getDetail(Long id) {
        if (id == null) {
            return null;
        }
        DishBom bom = this.getById(id);
        if (bom == null) {
            return null;
        }
        return buildDetail(bom);
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public DishBomDTO saveBom(DishBomDTO dto) {
        DishBom bom = new DishBom();
        fillBomFromDto(dto, bom, false);
        this.save(bom);
        saveItems(bom.getId(), dto.getItems());
        if (Integer.valueOf(1).equals(bom.getIsDefault())) {
            setAsDefault(bom.getId(), bom.getDishId());
        }
        return getDetail(bom.getId());
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public DishBomDTO updateBom(DishBomDTO dto) {
        if (dto == null || dto.getId() == null) {
            throw new RuntimeException("BOM ID is required");
        }
        DishBom bom = this.getById(dto.getId());
        if (bom == null) {
            throw new RuntimeException("BOM not found");
        }
        Long oldDishId = bom.getDishId();
        Integer oldIsDefault = bom.getIsDefault();
        fillBomFromDto(dto, bom, true);
        this.updateById(bom);
        deleteItemsByBomId(bom.getId());
        saveItems(bom.getId(), dto.getItems());

        if (Integer.valueOf(1).equals(bom.getIsDefault())) {
            setAsDefault(bom.getId(), bom.getDishId());
        } else if (Integer.valueOf(1).equals(oldIsDefault)) {
            ensureDishHasDefault(oldDishId);
        }
        return getDetail(bom.getId());
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public void deleteBom(Long id) {
        if (id == null) {
            return;
        }
        DishBom bom = this.getById(id);
        if (bom == null) {
            return;
        }
        Long dishId = bom.getDishId();
        boolean wasDefault = Integer.valueOf(1).equals(bom.getIsDefault());

        DishBom update = new DishBom();
        update.setId(bom.getId());
        update.setStatus(0);
        update.setIsDefault(0);
        this.updateById(update);

        if (wasDefault) {
            ensureDishHasDefault(dishId);
        }
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public DishBomDTO setDefault(Long id) {
        DishBom bom = this.getById(id);
        if (bom == null) {
            throw new RuntimeException("BOM not found");
        }
        if (!Integer.valueOf(1).equals(bom.getStatus())) {
            throw new RuntimeException("Only active BOM can be default");
        }
        setAsDefault(id, bom.getDishId());
        return getDetail(id);
    }

    private void fillBomFromDto(DishBomDTO dto, DishBom bom, boolean updateMode) {
        if (dto == null) {
            throw new RuntimeException("BOM payload is empty");
        }
        if (dto.getDishId() == null) {
            throw new RuntimeException("Dish is required");
        }
        Dish dish = dishMapper.selectById(dto.getDishId());
        if (dish == null) {
            throw new RuntimeException("Dish not found");
        }
        if (!StringUtils.hasText(dto.getBomName())) {
            throw new RuntimeException("BOM name is required");
        }

        String bomNo = StringUtils.hasText(dto.getBomNo()) ? dto.getBomNo().trim() : null;
        if (!StringUtils.hasText(bomNo)) {
            bomNo = updateMode && StringUtils.hasText(bom.getBomNo()) ? bom.getBomNo() : generateBomNo();
        }
        ensureUniqueBomNo(bomNo, bom.getId());

        bom.setBomNo(bomNo);
        bom.setBomName(dto.getBomName().trim());
        bom.setDishId(dish.getId());
        bom.setDishName(dish.getName());
        bom.setVersionNo(dto.getVersionNo() == null || dto.getVersionNo() <= 0 ? 1 : dto.getVersionNo());
        bom.setIsDefault(Integer.valueOf(1).equals(dto.getIsDefault()) ? 1 : 0);
        bom.setStatus(dto.getStatus() == null ? 1 : (dto.getStatus() == 0 ? 0 : 1));
        bom.setRemark(StringUtils.hasText(dto.getRemark()) ? dto.getRemark().trim() : null);
    }

    private void saveItems(Long bomId, List<DishBomDTO.Item> items) {
        if (bomId == null) {
            throw new RuntimeException("BOM ID is missing");
        }
        if (items == null || items.isEmpty()) {
            throw new RuntimeException("BOM items are required");
        }

        int savedCount = 0;
        int defaultSort = 1;
        Set<String> ingredientNames = new HashSet<String>();
        for (DishBomDTO.Item item : items) {
            if (item == null) {
                continue;
            }
            if (!StringUtils.hasText(item.getIngredientName())) {
                throw new RuntimeException("Ingredient name is required");
            }
            if (item.getQuantity() == null || item.getQuantity().compareTo(BigDecimal.ZERO) <= 0) {
                throw new RuntimeException("Ingredient quantity must be greater than 0");
            }
            if (!StringUtils.hasText(item.getUnit())) {
                throw new RuntimeException("Ingredient unit is required");
            }
            String ingredientName = item.getIngredientName().trim();
            String dedupeKey = ingredientName.toLowerCase();
            if (!ingredientNames.add(dedupeKey)) {
                throw new RuntimeException("Duplicate ingredient in BOM: " + ingredientName);
            }

            DishBomItem row = new DishBomItem();
            row.setBomId(bomId);
            row.setIngredientName(ingredientName);
            row.setQuantity(item.getQuantity());
            row.setUnit(item.getUnit().trim());
            row.setLossRate(item.getLossRate() == null ? BigDecimal.ZERO : item.getLossRate());
            row.setSortOrder(item.getSortOrder() == null ? defaultSort : item.getSortOrder());
            row.setNote(StringUtils.hasText(item.getNote()) ? item.getNote().trim() : null);
            dishBomItemMapper.insert(row);
            savedCount++;
            defaultSort++;
        }
        if (savedCount == 0) {
            throw new RuntimeException("BOM items are required");
        }
    }

    private void deleteItemsByBomId(Long bomId) {
        LambdaQueryWrapper<DishBomItem> wrapper = new LambdaQueryWrapper<DishBomItem>();
        wrapper.eq(DishBomItem::getBomId, bomId);
        dishBomItemMapper.delete(wrapper);
    }

    private DishBomDTO buildDetail(DishBom bom) {
        DishBomDTO dto = new DishBomDTO();
        dto.setId(bom.getId());
        dto.setBomNo(bom.getBomNo());
        dto.setBomName(bom.getBomName());
        dto.setDishId(bom.getDishId());
        dto.setDishName(bom.getDishName());
        dto.setVersionNo(bom.getVersionNo());
        dto.setIsDefault(bom.getIsDefault());
        dto.setStatus(bom.getStatus());
        dto.setRemark(bom.getRemark());
        dto.setCreateTime(bom.getCreateTime());
        dto.setUpdateTime(bom.getUpdateTime());

        LambdaQueryWrapper<DishBomItem> wrapper = new LambdaQueryWrapper<DishBomItem>();
        wrapper.eq(DishBomItem::getBomId, bom.getId())
                .orderByAsc(DishBomItem::getSortOrder)
                .orderByAsc(DishBomItem::getId);
        List<DishBomItem> rows = dishBomItemMapper.selectList(wrapper);
        List<DishBomDTO.Item> items = new ArrayList<DishBomDTO.Item>();
        for (DishBomItem row : rows) {
            DishBomDTO.Item item = new DishBomDTO.Item();
            item.setId(row.getId());
            item.setBomId(row.getBomId());
            item.setIngredientName(row.getIngredientName());
            item.setQuantity(row.getQuantity());
            item.setUnit(row.getUnit());
            item.setLossRate(row.getLossRate());
            item.setSortOrder(row.getSortOrder());
            item.setNote(row.getNote());
            items.add(item);
        }
        dto.setItems(items);
        return dto;
    }

    private void setAsDefault(Long bomId, Long dishId) {
        if (bomId == null || dishId == null) {
            return;
        }
        DishBom reset = new DishBom();
        reset.setIsDefault(0);
        this.update(reset, new LambdaUpdateWrapper<DishBom>()
                .eq(DishBom::getDishId, dishId)
                .ne(DishBom::getId, bomId));

        DishBom current = new DishBom();
        current.setIsDefault(1);
        current.setStatus(1);
        this.update(current, new LambdaUpdateWrapper<DishBom>()
                .eq(DishBom::getId, bomId));
    }

    private void ensureDishHasDefault(Long dishId) {
        if (dishId == null) {
            return;
        }
        LambdaQueryWrapper<DishBom> wrapper = new LambdaQueryWrapper<DishBom>();
        wrapper.eq(DishBom::getDishId, dishId)
                .eq(DishBom::getStatus, 1)
                .orderByDesc(DishBom::getUpdateTime)
                .orderByDesc(DishBom::getId)
                .last("LIMIT 1");
        DishBom candidate = this.getOne(wrapper);
        if (candidate != null) {
            setAsDefault(candidate.getId(), dishId);
        }
    }

    private void ensureUniqueBomNo(String bomNo, Long currentId) {
        LambdaQueryWrapper<DishBom> wrapper = new LambdaQueryWrapper<DishBom>();
        wrapper.eq(DishBom::getBomNo, bomNo);
        if (currentId != null) {
            wrapper.ne(DishBom::getId, currentId);
        }
        wrapper.last("LIMIT 1");
        if (this.getOne(wrapper) != null) {
            throw new RuntimeException("BOM number already exists");
        }
    }

    private String generateBomNo() {
        SimpleDateFormat sdf = new SimpleDateFormat("yyyyMMddHHmmss");
        int random = (int) (Math.random() * 9000) + 1000;
        return "BOM" + sdf.format(new Date()) + random;
    }
}
