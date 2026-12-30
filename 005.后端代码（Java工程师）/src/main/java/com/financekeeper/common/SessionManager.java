package com.financekeeper.common;

import java.security.SecureRandom;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

/**
 * 会话管理：token → userId（内存表，与 Express 版 sessions Map 等价）。
 * 服务重启后会话失效，需重新登录——原型足够；多实例部署换 Redis。
 */
public class SessionManager {

    private static final Map<String, Long> SESSIONS = new ConcurrentHashMap<>();
    private static final SecureRandom RANDOM = new SecureRandom();

    /** 签发新 token */
    public static String issue(Long userId) {
        byte[] buf = new byte[24];
        RANDOM.nextBytes(buf);
        String token = java.util.Base64.getUrlEncoder().withoutPadding().encodeToString(buf);
        SESSIONS.put(token, userId);
        return token;
    }

    /** 校验 token，返回 userId；无效返回 null */
    public static Long userIdOf(String token) {
        if (token == null || token.isBlank()) return null;
        return SESSIONS.get(token);
    }
}
