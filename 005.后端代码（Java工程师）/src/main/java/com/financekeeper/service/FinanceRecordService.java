package com.financekeeper.service;

import com.financekeeper.entity.FinanceRecord;
import com.financekeeper.mapper.AccountMapper;
import com.financekeeper.mapper.CategoryMapper;
import com.financekeeper.mapper.FinanceRecordMapper;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.YearMonth;
import java.util.List;

/** 记账服务（PRD 3.2.1） */
@Service
public class FinanceRecordService {

    private final FinanceRecordMapper recordMapper;
    private final CategoryMapper categoryMapper;
    private final AccountMapper accountMapper;

    public FinanceRecordService(FinanceRecordMapper recordMapper,
                                CategoryMapper categoryMapper,
                                AccountMapper accountMapper) {
        this.recordMapper = recordMapper;
        this.categoryMapper = categoryMapper;
        this.accountMapper = accountMapper;
    }

    /** 当月列表（JOIN 分类/账户名，倒序） */
    public List<FinanceRecord> list(Long userId, int year, int month) {
        LocalDate[] range = monthRange(year, month);
        return recordMapper.selectByMonth(userId, range[0], range[1]);
    }

    /** 新增：校验金额、类型、分类/账户归属（防串账） */
    public Long create(Long userId, String type, BigDecimal amount, Long categoryId,
                       Long accountId, String date, String note) {
        if (!"expense".equals(type) && !"income".equals(type)) {
            throw new IllegalArgumentException("收支类型无效");
        }
        if (amount == null || amount.signum() <= 0) {
            throw new IllegalArgumentException("请输入有效金额");
        }
        LocalDate recordDate;
        try {
            recordDate = LocalDate.parse(date.length() == 10 ? date : date.substring(0, 10));
        } catch (Exception e) {
            throw new IllegalArgumentException("日期格式错误，应为 yyyy-MM-dd");
        }
        if (categoryId != null && categoryMapper.selectByIdAndUser(categoryId, userId) == null) {
            throw new IllegalArgumentException("分类不存在");
        }
        if (accountId != null && accountMapper.selectByIdAndUser(accountId, userId) == null) {
            throw new IllegalArgumentException("账户不存在");
        }

        FinanceRecord record = new FinanceRecord();
        record.setUserId(userId);
        record.setType(type);
        record.setAmount(amount);
        record.setCategoryId(categoryId);
        record.setAccountId(accountId);
        record.setRecordDate(recordDate);
        record.setNote(note == null ? "" : note);
        recordMapper.insert(record);
        return record.getId();
    }

    public void delete(Long userId, Long id) {
        if (recordMapper.deleteByIdAndUser(id, userId) == 0) {
            throw new IllegalArgumentException("记录不存在");
        }
    }

    /** 某分类的记录数（分类删除提示用） */
    public int countByCategory(Long userId, Long categoryId) {
        return recordMapper.countByCategory(userId, categoryId);
    }

    /** [start, end]：某月 1 号 → 当月末 */
    public static LocalDate[] monthRange(int year, int month) {
        YearMonth ym = YearMonth.of(year, month);
        return new LocalDate[] {ym.atDay(1), ym.atEndOfMonth()};
    }
}
