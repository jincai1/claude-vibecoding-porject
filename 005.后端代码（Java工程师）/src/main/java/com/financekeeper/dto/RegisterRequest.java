package com.financekeeper.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

/** POST /api/auth/register 请求体（与 Express 版校验同规则） */
public class RegisterRequest {

    @NotBlank
    @Pattern(
        regexp = "^[\\u4e00-\\u9fa5A-Za-z0-9_]{2,20}$",
        message = "用户名需为 2-20 位中文、字母、数字或下划线")
    private String username;

    @NotBlank
    @Size(min = 4, message = "密码至少 4 位")
    private String password;

    public String getUsername() { return username; }
    public void setUsername(String username) { this.username = username; }
    public String getPassword() { return password; }
    public void setPassword(String password) { this.password = password; }
}
