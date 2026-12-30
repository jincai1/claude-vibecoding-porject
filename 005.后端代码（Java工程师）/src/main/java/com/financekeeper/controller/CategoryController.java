package com.financekeeper.controller;

import com.financekeeper.dto.CategoryRequest;
import com.financekeeper.entity.Category;
import com.financekeeper.service.CategoryService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

/**
 * 分类接口（PRD 3.2.2）：GET/POST /api/categories | PUT/DELETE /api/categories/{id}
 * GET 返回 {expense: [...], income: [...]}（与 Express 一致）
 */
@RestController
@RequestMapping("/api/categories")
public class CategoryController {

    private final CategoryService categoryService;

    public CategoryController(CategoryService categoryService) {
        this.categoryService = categoryService;
    }

    @GetMapping
    public Map<String, List<Category>> list(@RequestParam(required = false) String type,
                                            HttpServletRequest request) {
        return categoryService.list((Long) request.getAttribute("userId"), type);
    }

    @PostMapping
    public Map<String, Object> add(@Valid @RequestBody CategoryRequest req,
                                  @RequestParam String type,
                                  HttpServletRequest request) {
        return Map.of("category", toBrief(categoryService.add(
                (Long) request.getAttribute("userId"), type, req.getName(), req.getIcon())));
    }

    @PutMapping("/{id}")
    public Map<String, Object> update(@PathVariable Long id,
                                      @Valid @RequestBody CategoryRequest req,
                                      HttpServletRequest request) {
        return Map.of("category", toBrief(categoryService.update(
                (Long) request.getAttribute("userId"), id, req.getName(), req.getIcon())));
    }

    @DeleteMapping("/{id}")
    public Map<String, Object> delete(@PathVariable Long id, HttpServletRequest request) {
        categoryService.delete((Long) request.getAttribute("userId"), id);
        return Map.of("ok", true);
    }

    /** 前端契约：{id: String, name, icon, isOther} */
    private Map<String, Object> toBrief(Category c) {
        Map<String, Object> m = new java.util.LinkedHashMap<>();
        m.put("id", String.valueOf(c.getId()));
        m.put("type", c.getType());
        m.put("name", c.getName());
        m.put("icon", c.getIcon());
        m.put("isOther", Boolean.TRUE.equals(c.getIsOther()));
        return m;
    }
}
