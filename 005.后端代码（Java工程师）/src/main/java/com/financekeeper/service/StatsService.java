package com.financekeeper.service;

import com.financekeeper.mapper.FinanceRecordMapper;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * 统计服务（PRD 3.2.4）
 * 返回结构与 Express /api/stats 一致：
 * {year, month, totals, prevTotals, breakdown, trend}
 */
@Service
public class StatsService {

    private final FinanceRecordMapper recordMapper;

    public StatsService(FinanceRecordMapper recordMapper) {
        this.recordMapper = recordMapper;
    }

    public Map<String, Object> monthly(Long userId, int year, int month) {
        LocalDate[] cur = FinanceRecordService.monthRange(year, month);
        LocalDate[] prev = FinanceRecordService.monthRange(year, month - 1);

        Map<String, Object> totals = sumMap(userId, cur);
        Map<String, Object> prevTotals = sumMap(userId, prev);

        /* 分类占比（支出） */
        List<Map<String, Object>> rows = recordMapper.breakdownMonth(userId, cur[0], cur[1]);
        BigDecimal sum = BigDecimal.ZERO;
        for (Map<String, Object> r : rows) {
            sum = sum.add(toDecimal(r.get("amount")));
        }
        List<Map<String, Object>> breakdown = new ArrayList<>();
        for (Map<String, Object> r : rows) {
            Map<String, Object> item = new LinkedHashMap<>();
            item.put("id", String.valueOf(r.get("id")));
            item.put("name", r.get("name"));
            item.put("icon", r.get("icon"));
            item.put("amount", toDecimal(r.get("amount")));
            item.put("percent", sum.signum() > 0
                ? BigDecimal.valueOf(toDecimal(r.get("amount")).multiply(BigDecimal.valueOf(100)).divide(sum, 0, java.math.RoundingMode.HALF_UP).longValue())
                : 0L);
            breakdown.add(item);
        }

        /* 近 6 个月趋势（含当月） */
        List<Map<String, Object>> trend = new ArrayList<>();
        for (int i = 5; i >= 0; i--) {
            java.time.YearMonth ym = java.time.YearMonth.of(year, month).minusMonths(i);
            LocalDate[] range = FinanceRecordService.monthRange(ym.getYear(), ym.getMonthValue());
            Map<String, Object> t = sumMap(userId, range);
            Map<String, Object> point = new LinkedHashMap<>();
            point.put("label", ym.getMonthValue() + "月");
            point.put("income", t.get("income"));
            point.put("expense", t.get("expense"));
            trend.add(point);
        }

        Map<String, Object> result = new LinkedHashMap<>();
        result.put("year", year);
        result.put("month", month);
        result.put("totals", totals);
        result.put("prevTotals", prevTotals);
        result.put("breakdown", breakdown);
        result.put("trend", trend);
        return result;
    }

    /** SUM 聚合 → {income, expense}（BigDecimal） */
    private Map<String, Object> sumMap(Long userId, LocalDate[] range) {
        Map<String, Object> row = recordMapper.sumMonth(userId, range[0], range[1]);
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("income", row == null ? BigDecimal.ZERO : toDecimal(row.get("income")));
        m.put("expense", row == null ? BigDecimal.ZERO : toDecimal(row.get("expense")));
        return m;
    }

    private BigDecimal toDecimal(Object o) {
        if (o == null) return BigDecimal.ZERO;
        if (o instanceof BigDecimal bd) return bd;
        if (o instanceof Number n) return BigDecimal.valueOf(n.doubleValue());
        return new BigDecimal(o.toString());
    }
}
