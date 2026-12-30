package com.financekeeper.controller;

import com.financekeeper.dto.RecordRequest;
import com.financekeeper.service.FinanceRecordService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

/**
 * 记账接口（PRD 3.2.1）：
 * GET/POST /api/records | DELETE /api/records/{id}
 * GET 返回 {records, year, month}
 */
@RestController
@RequestMapping("/api/records")
public class FinanceRecordController {

    private final FinanceRecordService recordService;

    public FinanceRecordController(FinanceRecordService recordService) {
        this.recordService = recordService;
    }

    @GetMapping
    public Map<String, Object> list(@RequestParam(required = false) Integer year,
                                    @RequestParam(required = false) Integer month,
                                    HttpServletRequest request) {
        java.time.YearMonth ym = resolve(year, month);
        var records = recordService.list((Long) request.getAttribute("userId"),
                ym.getYear(), ym.getMonthValue());
        return Map.of("records", records, "year", ym.getYear(), "month", ym.getMonthValue());
    }

    @PostMapping
    public Map<String, Object> create(@Valid @RequestBody RecordRequest req,
                                      HttpServletRequest request) {
        Long id = recordService.create((Long) request.getAttribute("userId"),
                req.getType(), req.getAmount(), req.getCategoryId(), req.getAccountId(),
                req.getDate(), req.getNote());
        return Map.of("id", String.valueOf(id));
    }

    @DeleteMapping("/{id}")
    public Map<String, Object> delete(@PathVariable Long id, HttpServletRequest request) {
        recordService.delete((Long) request.getAttribute("userId"), id);
        return Map.of("ok", true);
    }

    /** year/month 缺省取当前月 */
    private java.time.YearMonth resolve(Integer year, Integer month) {
        if (year != null && month != null) {
            return java.time.YearMonth.of(year, month);
        }
        java.time.YearMonth now = java.time.YearMonth.now();
        return java.time.YearMonth.of(
                year != null ? year : now.getYear(),
                month != null ? month : now.getMonthValue());
    }
}
