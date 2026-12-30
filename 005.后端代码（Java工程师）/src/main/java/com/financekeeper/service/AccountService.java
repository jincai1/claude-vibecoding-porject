package com.financekeeper.service;

import com.financekeeper.entity.Account;
import com.financekeeper.mapper.AccountMapper;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.util.List;

/** 账户服务（PRD 3.2.3）。余额由 SQL 聚合：initial + 收入 − 支出 */
@Service
public class AccountService {

    private static final List<String> VALID_TYPES = List.of("cash", "bank", "wechat", "alipay");

    private final AccountMapper accountMapper;

    public AccountService(AccountMapper accountMapper) {
        this.accountMapper = accountMapper;
    }

    public List<Account> list(Long userId) {
        return accountMapper.selectByUserId(userId);
    }

    public Account add(Long userId, String name, String type, String initialBalance) {
        if (name == null || name.isBlank()) {
            throw new IllegalArgumentException("请输入账户名称");
        }
        String t = (type == null || type.isBlank()) ? "cash" : type;
        if (!VALID_TYPES.contains(t)) {
            throw new IllegalArgumentException("账户类型无效");
        }
        BigDecimal init = parseAmount(initialBalance);
        Account account = new Account();
        account.setUserId(userId);
        account.setName(name.trim());
        account.setType(t);
        account.setInitialBalance(init);
        accountMapper.insert(account);
        /* 重新查：带余额聚合 */
        return accountMapper.selectByIdAndUser(account.getId(), userId);
    }

    public Account update(Long userId, Long id, String name, String type, String initialBalance) {
        Account account = requireOwned(userId, id);
        if (name == null || name.isBlank()) {
            throw new IllegalArgumentException("请输入账户名称");
        }
        String t = (type == null || type.isBlank()) ? account.getType() : type;
        if (!VALID_TYPES.contains(t)) {
            throw new IllegalArgumentException("账户类型无效");
        }
        account.setName(name.trim());
        account.setType(t);
        account.setInitialBalance(parseAmount(initialBalance));
        accountMapper.update(account);
        return accountMapper.selectByIdAndUser(id, userId);
    }

    /** 删除：该账户下有记账记录则拒绝（PRD：防数据孤儿） */
    public void delete(Long userId, Long id) {
        requireOwned(userId, id);
        if (accountMapper.countRecordsByAccount(id, userId) > 0) {
            throw new IllegalStateException("该账户下有记账记录，无法删除");
        }
        accountMapper.deleteByIdAndUser(id, userId);
    }

    private Account requireOwned(Long userId, Long id) {
        Account account = accountMapper.selectByIdAndUser(id, userId);
        if (account == null) {
            throw new IllegalArgumentException("账户不存在");
        }
        return account;
    }

    private BigDecimal parseAmount(String s) {
        if (s == null || s.isBlank()) return BigDecimal.ZERO;
        try {
            return new BigDecimal(s);
        } catch (NumberFormatException e) {
            throw new IllegalArgumentException("金额格式错误");
        }
    }
}
