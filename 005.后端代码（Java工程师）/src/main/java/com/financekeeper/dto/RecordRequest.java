package com.financekeeper.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;

/** POST /api/records 请求体（与 Express 版校验一致） */
public class RecordRequest {

    @NotBlank
    private String type;            /* expense / income */

    @NotNull
    private BigDecimal amount;

    private Long categoryId;
    private Long accountId;

    @NotBlank
    private String date;            /* yyyy-MM-dd，service 层转 LocalDate */

    @Size(max = 200)
    private String note;

    public String getType() { return type; }
    public void setType(String type) { this.type = type; }
    public BigDecimal getAmount() { return amount; }
    public void setAmount(BigDecimal amount) { this.amount = amount; }
    public Long getCategoryId() { return categoryId; }
    public void setCategoryId(Long categoryId) { this.categoryId = categoryId; }
    public Long getAccountId() { return accountId; }
    public void setAccountId(Long accountId) { this.accountId = accountId; }
    public String getDate() { return date; }
    public void setDate(String date) { this.date = date; }
    public String getNote() { return note; }
    public void setNote(String note) { this.note = note; }
}
