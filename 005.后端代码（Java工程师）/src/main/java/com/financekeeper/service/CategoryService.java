package com.financekeeper.service;

import com.financekeeper.entity.Category;
import com.financekeeper.mapper.CategoryMapper;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * 分类服务（PRD 3.2.2）
 * - 「其他」分类（is_other=1）不可删
 * - 删除被引用分类时，记录归入该账号同类型的「其他」（事务）
 * - 排序：「其他」永远最后（SQL ORDER BY is_other ASC）
 */
@Service
public class CategoryService {

    private final CategoryMapper categoryMapper;

    public CategoryService(CategoryMapper categoryMapper) {
        this.categoryMapper = categoryMapper;
    }

    /** 返回 {expense: [...], income: [...]}（与 Express 契约一致） */
    public Map<String, List<Category>> list(Long userId, String type) {
        List<Category> all = categoryMapper.selectActiveByUser(userId, type);
        Map<String, List<Category>> grouped = new LinkedHashMap<>();
        grouped.put("expense", filterByType(all, "expense"));
        grouped.put("income", filterByType(all, "income"));
        return grouped;
    }

    public Category add(Long userId, String type, String name, String icon) {
        validate(type, name, icon);
        if (exists(userId, type, name)) {
            throw new IllegalStateException("同名分类已存在");
        }
        Category category = new Category();
        category.setUserId(userId);
        category.setType(type);
        category.setName(name.trim());
        category.setIcon(icon);
        category.setIsOther(false);
        categoryMapper.insert(category);
        return category;
    }

    public Category update(Long userId, Long id, String name, String icon) {
        if (name == null || name.isBlank()) throw new IllegalArgumentException("请输入分类名称");
        if (icon == null || icon.isBlank()) throw new IllegalArgumentException("请选择图标");
        Category category = requireOwned(userId, id);
        /* 同名检查（排除自身） */
        if (existsExcluding(userId, category.getType(), name.trim(), id)) {
            throw new IllegalStateException("同名分类已存在");
        }
        category.setName(name.trim());
        category.setIcon(icon);
        categoryMapper.update(category);
        return category;
    }

    /** 删除：被引用记录归入「其他」，「其他」不可删（事务） */
    @Transactional
    public void delete(Long userId, Long id) {
        Category category = requireOwned(userId, id);
        if (Boolean.TRUE.equals(category.getIsOther())) {
            throw new com.financekeeper.common.ApiException(403, "「其他」分类不可删除");
        }
        Category other = categoryMapper.selectOther(userId, category.getType());
        if (other != null) {
            categoryMapper.reassignRecordsToOther(other.getId(), userId, id);
        }
        categoryMapper.softDelete(id, userId);
    }

    /* ---------- 内部 ---------- */

    private Category requireOwned(Long userId, Long id) {
        Category category = categoryMapper.selectByIdAndUser(id, userId);
        if (category == null) throw new IllegalArgumentException("分类不存在");
        return category;
    }

    private void validate(String type, String name, String icon) {
        if (!"expense".equals(type) && !"income".equals(type)) {
            throw new IllegalArgumentException("分类类型无效");
        }
        if (name == null || name.isBlank()) throw new IllegalArgumentException("请输入分类名称");
        if (icon == null || icon.isBlank()) throw new IllegalArgumentException("请选择图标");
    }

    private boolean exists(Long userId, String type, String name) {
        return categoryMapper.selectActiveByUser(userId, type).stream()
                .anyMatch(c -> c.getName().equals(name));
    }

    private boolean existsExcluding(Long userId, String type, String name, Long excludeId) {
        return categoryMapper.selectActiveByUser(userId, type).stream()
                .anyMatch(c -> !c.getId().equals(excludeId) && c.getName().equals(name));
    }

    private List<Category> filterByType(List<Category> all, String type) {
        return all.stream().filter(c -> type.equals(c.getType())).toList();
    }
}
