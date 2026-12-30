package com.financekeeper.entity;

import java.math.BigDecimal;
import java.time.LocalDateTime;

/** accounts 表（PRD 3.2.3 账户管理） */
public class Account {

    private Long id;
    private Long userId;
    private String name;
    private String type;            /* cash / bank / wechat / alipay */
    private BigDecimal initialBalance;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;

    /* 列表接口附加：余额 = initial_balance + 收入合计 − 支出合计（PRD 3.2.3） */
    private BigDecimal balance;
    private BigDecimal incomeSum;
    private BigDecimal expenseSum;

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public Long getUserId() { return userId; }
    public void setUserId(Long userId) { this.userId = userId; }
    public String getName() { return name; }
    public void setName(String name) { this.name = name; }
    public String getType() { return type; }
    public void setType(String type) { this.type = type; }
    public BigDecimal getInitialBalance() { return initialBalance; }
    public void setInitialBalance(BigDecimal initialBalance) { this.initialBalance = initialBalance; }
    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }
    public LocalDateTime getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(LocalDateTime updatedAt) { this.updatedAt = updatedAt; }
    public BigDecimal getBalance() { return balance; }
    public void setBalance(BigDecimal balance) { this.balance = balance; }
    public BigDecimal getIncomeSum() { return incomeSum; }
    public void setIncomeSum(BigDecimal incomeSum) { this.incomeSum = incomeSum; }
    public BigDecimal getExpenseSum() { return expenseSum; }
    public void setExpenseSum(BigDecimal expenseSum) { this.expenseSum = expenseSum; }
}
