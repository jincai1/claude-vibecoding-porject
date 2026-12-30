package com.financekeeper.common;

/**
 * 带 HTTP 状态码的业务异常（与 Express 版错误码对齐）
 * - 401：登录失败（用户名不存在 / 密码错误）
 * - 403：禁止操作（「其他」分类不可删除）
 * - 409：冲突（重名 / 有记录账户不可删）
 */
public class ApiException extends RuntimeException {

    private final int status;

    public ApiException(int status, String message) {
        super(message);
        this.status = status;
    }

    public int getStatus() { return status; }
}
