package com.financekeeper.mapper;

import com.financekeeper.entity.FinanceRecord;
import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Param;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;

/** records 表 Mapper */
@Mapper
public interface FinanceRecordMapper {

    /** 当月记录（JOIN 分类/账户名，倒序） */
    List<FinanceRecord> selectByMonth(@Param("userId") Long userId,
                                      @Param("start") LocalDate start,
                                      @Param("end") LocalDate end);

    int insert(FinanceRecord record);

    int deleteByIdAndUser(@Param("id") Long id, @Param("userId") Long userId);

    /* ---- 统计聚合（StatsService 用，PRD 3.2.4） ---- */

    /** 某月收支合计 → {income, expense} */
    Map<String, Object> sumMonth(@Param("userId") Long userId,
                                 @Param("start") LocalDate start,
                                 @Param("end") LocalDate end);

    /** 某月支出分类占比 → [{id, name, icon, amount, percent}] */
    List<Map<String, Object>> breakdownMonth(@Param("userId") Long userId,
                                            @Param("start") LocalDate start,
                                            @Param("end") LocalDate end);

    /** 某月某分类的记录数（分类删除提示用） */
    int countByCategory(@Param("userId") Long userId, @Param("categoryId") Long categoryId);
}
