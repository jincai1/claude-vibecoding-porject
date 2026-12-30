package com.financekeeper;

import org.mybatis.spring.annotation.MapperScan;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

/**
 * 财务管家后端启动类
 *
 * 与 Express 版（003/backend）接口完全对齐：
 * /api/auth/**、/api/accounts、/api/categories、/api/records、/api/stats
 * 数据同一库 financekeeper（MySQL 8.0，表结构见 004.数据库脚本）。
 */
@SpringBootApplication
@MapperScan("com.financekeeper.mapper")
public class FinanceKeeperApplication {

    public static void main(String[] args) {
        SpringApplication.run(FinanceKeeperApplication.class, args);
    }
}
