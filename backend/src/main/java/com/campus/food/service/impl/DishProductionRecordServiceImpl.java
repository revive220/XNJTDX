package com.campus.food.service.impl;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.baomidou.mybatisplus.core.metadata.IPage;
import com.baomidou.mybatisplus.extension.plugins.pagination.Page;
import com.baomidou.mybatisplus.extension.service.impl.ServiceImpl;
import com.campus.food.dto.DishProductionDTO;
import com.campus.food.entity.Batch;
import com.campus.food.entity.CanteenWindow;
import com.campus.food.entity.Dish;
import com.campus.food.entity.DishBom;
import com.campus.food.entity.DishBomItem;
import com.campus.food.entity.DishProductionIngredient;
import com.campus.food.entity.DishProductionRecord;
import com.campus.food.entity.MealTime;
import com.campus.food.mapper.BatchMapper;
import com.campus.food.mapper.CanteenWindowMapper;
import com.campus.food.mapper.DishBomItemMapper;
import com.campus.food.mapper.DishBomMapper;
import com.campus.food.mapper.DishMapper;
import com.campus.food.mapper.DishProductionIngredientMapper;
import com.campus.food.mapper.DishProductionRecordMapper;
import com.campus.food.mapper.MealTimeMapper;
import com.campus.food.service.DishProductionRecordService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.text.SimpleDateFormat;
import java.util.ArrayList;
import java.util.Date;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Set;

@Service
public class DishProductionRecordServiceImpl extends ServiceImpl<DishProductionRecordMapper, DishProductionRecord>
        implements DishProductionRecordService {

    @Autowired
    private DishProductionIngredientMapper dishProductionIngredientMapper;

    @Autowired
    private BatchMapper batchMapper;

    @Autowired
    private DishMapper dishMapper;

    @Autowired
    private CanteenWindowMapper canteenWindowMapper;

    @Autowired
    private MealTimeMapper mealTimeMapper;

    @Autowired
    private DishBomMapper dishBomMapper;

    @Autowired
    private DishBomItemMapper dishBomItemMapper;

    @Override
    @Transactional(rollbackFor = Exception.class)
    public DishProductionDTO saveRecord(DishProductionDTO dto) {
        DishProductionRecord record = new DishProductionRecord();
        fillRecord(record, dto, false);
        validateBomIngredients(record.getDishId(), dto.getIngredients());
        this.save(record);
        saveIngredients(record.getId(), dto.getIngredients());
        return getDetail(record.getId());
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public DishProductionDTO updateRecord(DishProductionDTO dto) {
        if (dto.getId() == null) {
            throw new RuntimeException("Production record id cannot be null");
        }
        DishProductionRecord record = this.getById(dto.getId());
        if (record == null) {
            throw new RuntimeException("Production record does not exist");
        }
        fillRecord(record, dto, true);
        validateBomIngredients(record.getDishId(), dto.getIngredients());
        this.updateById(record);
        rollbackIngredientsStock(record.getId());
        dishProductionIngredientMapper.delete(new LambdaQueryWrapper<DishProductionIngredient>()
                .eq(DishProductionIngredient::getProductionRecordId, record.getId()));
        saveIngredients(record.getId(), dto.getIngredients());
        return getDetail(record.getId());
    }

    @Override
    public DishProductionDTO getDetail(Long id) {
        DishProductionRecord record = this.getById(id);
        if (record == null) {
            return null;
        }
        return buildDetail(record);
    }

    @Override
    public DishProductionDTO getByFinishedBatchNo(String finishedBatchNo) {
        LambdaQueryWrapper<DishProductionRecord> wrapper = new LambdaQueryWrapper<DishProductionRecord>();
        wrapper.eq(DishProductionRecord::getFinishedBatchNo, finishedBatchNo).last("LIMIT 1");
        DishProductionRecord record = this.getOne(wrapper);
        return record == null ? null : buildDetail(record);
    }

    @Override
    public IPage<DishProductionRecord> pageList(Integer pageNum, Integer pageSize, String keyword, Long windowId) {
        Page<DishProductionRecord> page = new Page<DishProductionRecord>(pageNum, pageSize);
        LambdaQueryWrapper<DishProductionRecord> wrapper = new LambdaQueryWrapper<DishProductionRecord>();
        if (StringUtils.hasText(keyword)) {
            wrapper.and(query -> query.like(DishProductionRecord::getProductionNo, keyword)
                    .or().like(DishProductionRecord::getFinishedBatchNo, keyword)
                    .or().like(DishProductionRecord::getDishName, keyword)
                    .or().like(DishProductionRecord::getMealTimeName, keyword)
                    .or().like(DishProductionRecord::getProducerName, keyword));
        }
        if (windowId != null) {
            wrapper.eq(DishProductionRecord::getWindowId, windowId);
        }
        wrapper.orderByDesc(DishProductionRecord::getProductionTime).orderByDesc(DishProductionRecord::getCreateTime);
        return this.page(page, wrapper);
    }

    @Override
    public List<DishProductionRecord> listAvailable(Long windowId, Long dishId, Long mealTimeId) {
        LambdaQueryWrapper<DishProductionRecord> wrapper = new LambdaQueryWrapper<DishProductionRecord>();
        if (windowId != null) {
            wrapper.eq(DishProductionRecord::getWindowId, windowId);
        }
        if (dishId != null) {
            wrapper.eq(DishProductionRecord::getDishId, dishId);
        }
        if (mealTimeId != null) {
            wrapper.eq(DishProductionRecord::getMealTimeId, mealTimeId);
        }
        wrapper.orderByDesc(DishProductionRecord::getProductionTime).orderByDesc(DishProductionRecord::getCreateTime).last("LIMIT 200");
        return this.list(wrapper);
    }

    @Override
    public String generateFinishedBatchNo(Long mealTimeId, Date productionTime) {
        if (mealTimeId == null) {
            throw new RuntimeException("Please select meal time");
        }
        MealTime mealTime = mealTimeMapper.selectById(mealTimeId);
        if (mealTime == null || mealTime.getStatus() == null || mealTime.getStatus() != 1) {
            throw new RuntimeException("Meal time does not exist or is disabled");
        }
        Date targetDate = productionTime != null ? productionTime : new Date();
        String day = new SimpleDateFormat("yyyyMMdd").format(targetDate);
        String mealCode = buildMealCode(mealTime.getName());
        String prefix = "FB" + day + "-" + mealCode + "-";

        long sequence = this.count(new LambdaQueryWrapper<DishProductionRecord>()
                .likeRight(DishProductionRecord::getFinishedBatchNo, prefix)) + 1;
        String batchNo = prefix + formatSequence(sequence);
        while (existsFinishedBatchNo(batchNo, null)) {
            sequence++;
            batchNo = prefix + formatSequence(sequence);
        }
        return batchNo;
    }

    private DishProductionDTO buildDetail(DishProductionRecord record) {
        DishProductionDTO dto = new DishProductionDTO();
        dto.setId(record.getId());
        dto.setProductionNo(record.getProductionNo());
        dto.setDishId(record.getDishId());
        dto.setDishName(record.getDishName());
        dto.setMealTimeId(record.getMealTimeId());
        dto.setMealTimeName(record.getMealTimeName());
        dto.setWindowId(record.getWindowId());
        dto.setWindowName(record.getWindowName());
        dto.setProducerId(record.getProducerId());
        dto.setProducerName(record.getProducerName());
        dto.setFinishedBatchNo(record.getFinishedBatchNo());
        dto.setFinishedQuantity(record.getFinishedQuantity());
        dto.setUnit(record.getUnit());
        dto.setProductionTime(record.getProductionTime());
        dto.setNote(record.getNote());
        dto.setImageUrls(record.getImageUrls());

        LambdaQueryWrapper<DishProductionIngredient> wrapper = new LambdaQueryWrapper<DishProductionIngredient>();
        wrapper.eq(DishProductionIngredient::getProductionRecordId, record.getId()).orderByAsc(DishProductionIngredient::getId);
        List<DishProductionIngredient> ingredients = dishProductionIngredientMapper.selectList(wrapper);
        List<DishProductionDTO.IngredientItem> items = new ArrayList<DishProductionDTO.IngredientItem>();
        for (DishProductionIngredient ingredient : ingredients) {
            DishProductionDTO.IngredientItem item = new DishProductionDTO.IngredientItem();
            item.setId(ingredient.getId());
            item.setBatchId(ingredient.getBatchId());
            item.setBatchNo(ingredient.getBatchNo());
            item.setIngredientName(ingredient.getIngredientName());
            item.setQuantity(ingredient.getQuantity());
            item.setUnit(ingredient.getUnit());
            item.setNote(ingredient.getNote());
            items.add(item);
        }
        dto.setIngredients(items);
        return dto;
    }

    private void fillRecord(DishProductionRecord record, DishProductionDTO dto, boolean keepProductionNo) {
        if (dto.getDishId() == null) {
            throw new RuntimeException("Please select a dish");
        }
        if (dto.getMealTimeId() == null) {
            throw new RuntimeException("Please select meal time");
        }
        if (!StringUtils.hasText(dto.getProducerName())) {
            throw new RuntimeException("Please input producer name");
        }
        if (dto.getIngredients() == null || dto.getIngredients().isEmpty()) {
            throw new RuntimeException("Please select at least one ingredient batch");
        }

        Dish dish = dishMapper.selectById(dto.getDishId());
        if (dish == null) {
            throw new RuntimeException("Dish does not exist");
        }
        MealTime mealTime = mealTimeMapper.selectById(dto.getMealTimeId());
        if (mealTime == null || mealTime.getStatus() == null || mealTime.getStatus() != 1) {
            throw new RuntimeException("Meal time does not exist or is disabled");
        }

        Long resolvedWindowId = dish.getWindowId() != null ? dish.getWindowId() : dto.getWindowId();
        if (resolvedWindowId == null) {
            throw new RuntimeException("Dish is not bound to a window");
        }
        CanteenWindow window = canteenWindowMapper.selectById(resolvedWindowId);
        if (window == null) {
            throw new RuntimeException("Window does not exist");
        }

        Date resolvedProductionTime = dto.getProductionTime() != null ? dto.getProductionTime() : new Date();
        String resolvedFinishedBatchNo = StringUtils.hasText(dto.getFinishedBatchNo())
                ? dto.getFinishedBatchNo().trim()
                : generateFinishedBatchNo(dto.getMealTimeId(), resolvedProductionTime);
        ensureUniqueFinishedBatchNo(resolvedFinishedBatchNo, dto.getId());

        if (!keepProductionNo || !StringUtils.hasText(record.getProductionNo())) {
            record.setProductionNo(StringUtils.hasText(dto.getProductionNo()) ? dto.getProductionNo().trim() : generateProductionNo());
        }
        record.setDishId(dish.getId());
        record.setDishName(StringUtils.hasText(dto.getDishName()) ? dto.getDishName().trim() : dish.getName());
        record.setMealTimeId(mealTime.getId());
        record.setMealTimeName(StringUtils.hasText(dto.getMealTimeName()) ? dto.getMealTimeName().trim() : mealTime.getName());
        record.setWindowId(window.getId());
        record.setWindowName(StringUtils.hasText(dto.getWindowName()) ? dto.getWindowName().trim() : window.getName());
        record.setProducerId(dto.getProducerId());
        record.setProducerName(dto.getProducerName().trim());
        record.setFinishedBatchNo(resolvedFinishedBatchNo);
        record.setFinishedQuantity(dto.getFinishedQuantity());
        record.setUnit("\u4efd");
        record.setProductionTime(resolvedProductionTime);
        record.setNote(StringUtils.hasText(dto.getNote()) ? dto.getNote().trim() : null);
        record.setImageUrls(StringUtils.hasText(dto.getImageUrls()) ? dto.getImageUrls().trim() : null);
    }

    private void saveIngredients(Long productionRecordId, List<DishProductionDTO.IngredientItem> ingredientItems) {
        for (int i = 0; i < ingredientItems.size(); i++) {
            DishProductionDTO.IngredientItem ingredientItem = ingredientItems.get(i);
            if (ingredientItem == null) {
                throw new RuntimeException("原料明细第 " + (i + 1) + " 行不能为空");
            }
            Batch batch = resolveBatch(ingredientItem);
            if (batch == null) {
                throw new RuntimeException("原料明细第 " + (i + 1) + " 行批次不存在");
            }
            if (!StringUtils.hasText(batch.getBatchNo())) {
                throw new RuntimeException("原料批次号不能为空");
            }
            if (batch.getStatus() == null || batch.getStatus() != 1) {
                throw new RuntimeException("原料批次[" + batch.getBatchNo() + "]已停用，无法使用");
            }
            if (batch.getExpiryDate() != null && batch.getExpiryDate().before(new Date())) {
                batch.setStatus(0);
                batchMapper.updateById(batch);
                throw new RuntimeException("原料批次[" + batch.getBatchNo() + "]已过期，无法使用");
            }

            BigDecimal inputQuantity = ingredientItem.getQuantity();
            if (inputQuantity == null || inputQuantity.compareTo(BigDecimal.ZERO) <= 0) {
                throw new RuntimeException("原料批次[" + batch.getBatchNo() + "]使用数量必须大于0");
            }

            String batchUnit = StringUtils.hasText(batch.getUnit()) ? batch.getUnit().trim() : null;
            String useUnit = StringUtils.hasText(ingredientItem.getUnit()) ? ingredientItem.getUnit().trim() : batchUnit;
            if (!StringUtils.hasText(useUnit)) {
                throw new RuntimeException("原料批次[" + batch.getBatchNo() + "]使用单位不能为空");
            }
            if (!StringUtils.hasText(batchUnit)) {
                batchUnit = useUnit;
                batch.setUnit(batchUnit);
            }

            BigDecimal requiredInBatchUnit = convertToBatchUnit(inputQuantity, useUnit, batchUnit, batch.getBatchNo());

            BigDecimal remaining = batch.getRemainingQuantity();
            if (remaining == null) {
                remaining = batch.getQuantity() != null ? batch.getQuantity() : BigDecimal.ZERO;
            }
            if (remaining.compareTo(requiredInBatchUnit) < 0) {
                throw new RuntimeException("原料批次[" + batch.getBatchNo() + "]库存不足。当前剩余 "
                        + remaining + " " + batchUnit + "，需要 "
                        + requiredInBatchUnit + " " + batchUnit
                        + "（录入 " + inputQuantity + " " + useUnit + "）");
            }

            BigDecimal newRemaining = remaining.subtract(requiredInBatchUnit);
            if (newRemaining.compareTo(BigDecimal.ZERO) < 0) {
                newRemaining = BigDecimal.ZERO;
            }
            batch.setRemainingQuantity(newRemaining);
            if (newRemaining.compareTo(BigDecimal.ZERO) <= 0) {
                batch.setStatus(0);
            }
            batchMapper.updateById(batch);

            String ingredientName = StringUtils.hasText(ingredientItem.getIngredientName())
                    ? ingredientItem.getIngredientName().trim() : batch.getName();
            if (!StringUtils.hasText(ingredientName)) {
                throw new RuntimeException("原料批次[" + batch.getBatchNo() + "]名称不能为空");
            }

            DishProductionIngredient ingredient = new DishProductionIngredient();
            ingredient.setProductionRecordId(productionRecordId);
            ingredient.setBatchId(batch.getId());
            ingredient.setBatchNo(batch.getBatchNo());
            ingredient.setIngredientName(ingredientName);
            ingredient.setQuantity(inputQuantity);
            ingredient.setUnit(useUnit);
            ingredient.setNote(StringUtils.hasText(ingredientItem.getNote()) ? ingredientItem.getNote().trim() : null);
            dishProductionIngredientMapper.insert(ingredient);
        }
    }
    private Batch resolveBatch(DishProductionDTO.IngredientItem ingredientItem) {
        if (ingredientItem == null) {
            return null;
        }
        if (ingredientItem.getBatchId() != null) {
            return batchMapper.selectById(ingredientItem.getBatchId());
        }
        if (StringUtils.hasText(ingredientItem.getBatchNo())) {
            LambdaQueryWrapper<Batch> wrapper = new LambdaQueryWrapper<Batch>();
            wrapper.eq(Batch::getBatchNo, ingredientItem.getBatchNo().trim()).last("LIMIT 1");
            return batchMapper.selectOne(wrapper);
        }
        return null;
    }

    private void validateBomIngredients(Long dishId, List<DishProductionDTO.IngredientItem> ingredientItems) {
        if (dishId == null || ingredientItems == null || ingredientItems.isEmpty()) {
            return;
        }
        DishBom defaultBom = dishBomMapper.selectOne(new LambdaQueryWrapper<DishBom>()
                .eq(DishBom::getDishId, dishId)
                .eq(DishBom::getStatus, 1)
                .eq(DishBom::getIsDefault, 1)
                .last("LIMIT 1"));
        if (defaultBom == null) {
            return;
        }
        List<DishBomItem> bomItems = dishBomItemMapper.selectList(new LambdaQueryWrapper<DishBomItem>()
                .eq(DishBomItem::getBomId, defaultBom.getId()));
        if (bomItems == null || bomItems.isEmpty()) {
            return;
        }

        Set<String> provided = new HashSet<String>();
        for (DishProductionDTO.IngredientItem item : ingredientItems) {
            if (item == null) {
                continue;
            }
            if (StringUtils.hasText(item.getIngredientName())) {
                provided.add(normalizeIngredientName(item.getIngredientName()));
            }
            Batch batch = resolveBatch(item);
            if (batch != null && StringUtils.hasText(batch.getName())) {
                provided.add(normalizeIngredientName(batch.getName()));
            }
        }

        List<String> missing = new ArrayList<String>();
        for (DishBomItem bomItem : bomItems) {
            if (!StringUtils.hasText(bomItem.getIngredientName())) {
                continue;
            }
            String standard = normalizeIngredientName(bomItem.getIngredientName());
            if (!containsIngredient(standard, provided)) {
                missing.add(bomItem.getIngredientName());
            }
        }
        if (!missing.isEmpty()) {
            throw new RuntimeException("Missing key BOM ingredients: " + String.join(", ", missing));
        }
    }

    private boolean containsIngredient(String standard, Set<String> provided) {
        if (!StringUtils.hasText(standard)) {
            return true;
        }
        if (provided == null || provided.isEmpty()) {
            return false;
        }
        for (String current : provided) {
            if (!StringUtils.hasText(current)) {
                continue;
            }
            if (current.equals(standard)) {
                return true;
            }
            if ((current.length() >= 2 && current.contains(standard))
                    || (standard.length() >= 2 && standard.contains(current))) {
                return true;
            }
        }
        return false;
    }

    private String normalizeIngredientName(String raw) {
        if (!StringUtils.hasText(raw)) {
            return "";
        }
        return raw.trim().toLowerCase(Locale.ROOT)
                .replaceAll("[\\s\\-_/()锛堬級]", "");
    }

    private void rollbackIngredientsStock(Long productionRecordId) {
        if (productionRecordId == null) {
            return;
        }
        List<DishProductionIngredient> oldItems = dishProductionIngredientMapper.selectList(
                new LambdaQueryWrapper<DishProductionIngredient>()
                        .eq(DishProductionIngredient::getProductionRecordId, productionRecordId));
        for (DishProductionIngredient item : oldItems) {
            if (item == null || item.getQuantity() == null || item.getQuantity().compareTo(BigDecimal.ZERO) <= 0) {
                continue;
            }
            Batch batch = null;
            if (item.getBatchId() != null) {
                batch = batchMapper.selectById(item.getBatchId());
            }
            if (batch == null && StringUtils.hasText(item.getBatchNo())) {
                batch = batchMapper.selectOne(new LambdaQueryWrapper<Batch>()
                        .eq(Batch::getBatchNo, item.getBatchNo())
                        .last("LIMIT 1"));
            }
            if (batch == null) {
                continue;
            }

            String batchUnit = StringUtils.hasText(batch.getUnit()) ? batch.getUnit().trim() : null;
            String usedUnit = StringUtils.hasText(item.getUnit()) ? item.getUnit().trim() : batchUnit;
            if (!StringUtils.hasText(batchUnit)) {
                batchUnit = usedUnit;
                batch.setUnit(batchUnit);
            }
            BigDecimal restoreInBatchUnit = convertToBatchUnit(item.getQuantity(), usedUnit, batchUnit, batch.getBatchNo());

            BigDecimal remaining = batch.getRemainingQuantity();
            if (remaining == null) {
                remaining = batch.getQuantity() != null ? batch.getQuantity() : BigDecimal.ZERO;
            }
            batch.setRemainingQuantity(remaining.add(restoreInBatchUnit));
            if (batch.getStatus() == null || batch.getStatus() == 0) {
                boolean notExpired = batch.getExpiryDate() == null || !batch.getExpiryDate().before(new Date());
                if (notExpired) {
                    batch.setStatus(1);
                }
            }
            batchMapper.updateById(batch);
        }
    }

    private BigDecimal convertToBatchUnit(BigDecimal quantity, String useUnit, String batchUnit, String batchNo) {
        if (quantity == null || quantity.compareTo(BigDecimal.ZERO) <= 0) {
            throw new RuntimeException("原料批次[" + batchNo + "]使用数量必须大于0");
        }
        String from = StringUtils.hasText(useUnit) ? useUnit.trim() : "";
        String to = StringUtils.hasText(batchUnit) ? batchUnit.trim() : "";
        if (!StringUtils.hasText(from) && StringUtils.hasText(to)) {
            from = to;
        }
        if (!StringUtils.hasText(to) && StringUtils.hasText(from)) {
            to = from;
        }
        if (!StringUtils.hasText(from) || !StringUtils.hasText(to)) {
            throw new RuntimeException("原料批次[" + batchNo + "]单位不能为空");
        }
        if (from.equalsIgnoreCase(to)) {
            return quantity;
        }

        String fromWeight = normalizeWeightUnit(from);
        String toWeight = normalizeWeightUnit(to);
        if (StringUtils.hasText(fromWeight) && StringUtils.hasText(toWeight)) {
            if (fromWeight.equals(toWeight)) {
                return quantity;
            }
            if ("kg".equals(fromWeight) && "g".equals(toWeight)) {
                return quantity.multiply(new BigDecimal("1000"));
            }
            if ("g".equals(fromWeight) && "kg".equals(toWeight)) {
                return quantity.divide(new BigDecimal("1000"), 6, RoundingMode.HALF_UP);
            }
        }
        throw new RuntimeException("原料批次[" + batchNo + "]单位不匹配，批次单位 " + to + "，录入单位 " + from);
    }

    private String normalizeWeightUnit(String unit) {
        if (!StringUtils.hasText(unit)) {
            return "";
        }
        String value = unit.trim().toLowerCase(Locale.ROOT);
        if ("kg".equals(value) || "kgs".equals(value) || "公斤".equals(value) || "千克".equals(value) || "kilogram".equals(value)) {
            return "kg";
        }
        if ("g".equals(value) || "克".equals(value) || "gram".equals(value)) {
            return "g";
        }
        return "";
    }
    private void ensureUniqueFinishedBatchNo(String finishedBatchNo, Long currentId) {
        if (existsFinishedBatchNo(finishedBatchNo, currentId)) {
            throw new RuntimeException("Finished batch no already exists");
        }
    }

    private boolean existsFinishedBatchNo(String finishedBatchNo, Long currentId) {
        LambdaQueryWrapper<DishProductionRecord> wrapper = new LambdaQueryWrapper<DishProductionRecord>();
        wrapper.eq(DishProductionRecord::getFinishedBatchNo, finishedBatchNo);
        if (currentId != null) {
            wrapper.ne(DishProductionRecord::getId, currentId);
        }
        wrapper.last("LIMIT 1");
        return this.getOne(wrapper) != null;
    }

    private String buildMealCode(String mealName) {
        if (!StringUtils.hasText(mealName)) {
            return "MEAL";
        }
        String name = mealName.trim().toUpperCase(Locale.ROOT);
        if (name.contains("\u65e9") || name.contains("BREAKFAST")) {
            return "BREAKFAST";
        }
        if (name.contains("\u5348") || name.contains("LUNCH")) {
            return "LUNCH";
        }
        if (name.contains("\u665a") || name.contains("DINNER")) {
            return "DINNER";
        }
        return "MEAL";
    }

    private String formatSequence(long sequence) {
        if (sequence < 1) {
            sequence = 1;
        }
        return String.format("%03d", sequence);
    }

    private String generateProductionNo() {
        SimpleDateFormat sdf = new SimpleDateFormat("yyyyMMddHHmmss");
        int random = (int) (Math.random() * 9000) + 1000;
        return "PR" + sdf.format(new Date()) + random;
    }
}


