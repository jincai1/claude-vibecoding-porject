package com.financekeeper.controller;

import com.financekeeper.service.StatsService;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.web.bind.annotation.*;

import java.time.YearMonth;
import java.util.Map;

/**
 * 统计接口（PRD 3.2.4）：GET /api/stats?year=&month=
 * 返回 {year, month, totals, prevTotals, breakdown, trend}
 */
@RestController
@RequestMapping("/api/stats")
public class StatsController {

    private final StatsService statsService;

    public StatsController(StatsService statsService) {
        this.statsService = statsService;
    }

    @GetMapping
    public Map<String, Object> stats(@RequestParam(required = false) Integer year,
                                     @RequestParam(required = false) Integer month,
                                     HttpServletRequest request) {
        YearMonth ym = (year != null && month != null)
                ? YearMonth.of(year, month)
                : YearMonth.now();
        return statsService.monthly((Long) request.getAttribute("userId"),
                ym.getYear(), ym.getMonthValue());
    }
}
