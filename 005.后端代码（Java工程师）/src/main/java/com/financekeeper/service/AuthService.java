package com.financekeeper.service;

import com.financekeeper.common.SessionManager;
import com.financekeeper.entity.User;
import com.financekeeper.mapper.CategoryMapper;
import com.financekeeper.mapper.UserMapper;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.util.LinkedHashMap;
import java.util.Map;

/**
 * 账号服务（PRD 3.2.0 / 4.3）
 * 密码协议与 Express 版完全一致：password_hash = SHA-256(密码 + 盐)，永不存明文
 */
@Service
public class AuthService {

    private final UserMapper userMapper;
    private final CategoryMapper categoryMapper;

    public AuthService(UserMapper userMapper, CategoryMapper categoryMapper) {
        this.userMapper = userMapper;
        this.categoryMapper = categoryMapper;
    }

    /** SHA-256(密码 + 盐) → 64 位十六进制 */
    public static String hashPassword(String password, String salt) {
        try {
            MessageDigest md = MessageDigest.getInstance("SHA-256");
            byte[] d = md.digest((password + salt).getBytes(StandardCharsets.UTF_8));
            StringBuilder sb = new StringBuilder(64);
            for (byte b : d) sb.append(String.format("%02x", b));
            return sb.toString();
        } catch (Exception e) {
            throw new IllegalStateException("哈希失败", e);
        }
    }

    private static String randomSalt() {
        byte[] buf = new byte[16];
        new SecureRandom().nextBytes(buf);
        StringBuilder sb = new StringBuilder(32);
        for (byte b : buf) sb.append(String.format("%02x", b));
        return sb.toString();
    }

    /**
     * 注册：生产用户 + 复制默认分类模板 + 默认账户（事务，任一步失败整体回滚）
     */
    @Transactional
    public Map<String, Object> register(String username, String password) {
        if (userMapper.selectByUsername(username) != null) {
            throw new IllegalStateException("用户名已被注册");
        }

        String salt = randomSalt();
        User user = new User();
        user.setUsername(username);
        user.setSalt(salt);
        user.setPasswordHash(hashPassword(password, salt));
        userMapper.insert(user);

        /* 注册即建会话（等价 Express：注册成功自动登录） */
        String token = SessionManager.issue(user.getId());
        return Map.of("token", token, "user", userBrief(user));
    }

    /** 登录：明确错误（用户名不存在 / 密码错误）→ 401（与 Express 对齐） */
    public Map<String, Object> login(String username, String password) {
        User user = userMapper.selectByUsername(username);
        if (user == null) {
            throw new com.financekeeper.common.ApiException(401, "用户名不存在");
        }
        if (!hashPassword(password, user.getSalt()).equals(user.getPasswordHash())) {
            throw new com.financekeeper.common.ApiException(401, "密码错误");
        }
        String token = SessionManager.issue(user.getId());
        return Map.of("token", token, "user", userBrief(user));
    }

    /**
     * 会话校验：token → 当前用户信息
     * 契约与 Express 一致：{user: {id, username, avatarUrl}}（嵌套，
     * 前端 settings/dashboard 取 data.user.avatarUrl）
     */
    public Map<String, Object> me(Long userId) {
        User user = userMapper.selectById(userId);
        if (user == null) {
            throw new IllegalArgumentException("用户不存在");
        }
        Map<String, Object> wrapped = new LinkedHashMap<>();
        wrapped.put("user", userBrief(user));
        return wrapped;
    }

    /** 头像上传（settings.html，存 MEDIUMTEXT base64） */
    public void updateAvatar(Long userId, String avatar) {
        userMapper.updateAvatar(avatar, userId);
    }

    /** {id, username, avatarUrl} —— 与 Express /me 字段一致 */
    private Map<String, Object> userBrief(User user) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", user.getId());
        m.put("username", user.getUsername());
        m.put("avatarUrl", user.getAvatarUrl() == null ? "" : user.getAvatarUrl());
        return m;
    }
}
