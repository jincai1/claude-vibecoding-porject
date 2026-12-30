package com.financekeeper.mapper;

import com.financekeeper.entity.User;
import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Param;

/** users 表 Mapper */
@Mapper
public interface UserMapper {

    User selectByUsername(@Param("username") String username);

    User selectById(@Param("id") Long id);

    int insert(User user);

    int updateAvatar(@Param("avatarUrl") String avatarUrl, @Param("id") Long id);
}
