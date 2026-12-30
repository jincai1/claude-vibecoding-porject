package com.financekeeper.mapper;

import com.financekeeper.entity.Account;
import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Param;

import java.util.List;

/** accounts 表 Mapper */
@Mapper
public interface AccountMapper {

    List<Account> selectByUserId(@Param("userId") Long userId);

    Account selectByIdAndUser(@Param("id") Long id, @Param("userId") Long userId);

    int insert(Account account);

    int update(Account account);

    int deleteByIdAndUser(@Param("id") Long id, @Param("userId") Long userId);

    /** 该账户下是否有记账记录（删除账户前校验） */
    int countRecordsByAccount(@Param("accountId") Long accountId, @Param("userId") Long userId);
}
