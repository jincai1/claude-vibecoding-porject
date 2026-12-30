package com.financekeeper.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/** POST/PUT /api/accounts 请求体 */
public class AccountRequest {

    @NotBlank
    @Size(max = 50, message = "账户名称过长")
    private String name;

    /** cash / bank / wechat / alipay，为空默认 cash */
    private String type;

    private String initialBalance;   /* 字符串接收，service 层转 BigDecimal */

    public String getName() { return name; }
    public void setName(String name) { this.name = name; }
    public String getType() { return type; }
    public void setType(String type) { this.type = type; }
    public String getInitialBalance() { return initialBalance; }
    public void setInitialBalance(String initialBalance) { this.initialBalance = initialBalance; }
}
