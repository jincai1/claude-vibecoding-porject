package com.financekeeper.common;

import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.stereotype.Component;
import org.springframework.web.servlet.HandlerInterceptor;

import java.util.Map;

/**
 * 会话拦截器：校验 Authorization: Bearer <token>（等价于 Express 的 requireAuth 中间件）。
 * 放行：POST /api/auth/register、POST /api/auth/login、GET /api/health。
 * 校验失败写 401 {error:"未登录或会话已失效"}。
 */
@Component
public class AuthInterceptor implements HandlerInterceptor {

    private static final ObjectMapper MAPPER = new ObjectMapper();

    @Override
    public boolean preHandle(HttpServletRequest request, HttpServletResponse response, Object handler) throws Exception {
        String path = request.getRequestURI();

        /* CORS 预检（OPTIONS）：必须放行，否则浏览器跨域请求全部失败 */
        if ("OPTIONS".equals(request.getMethod())) {
            return true;
        }

        /* 放行：注册 / 登录 / 健康检查 */
        if ("POST".equals(request.getMethod()) && (path.equals("/api/auth/register") || path.equals("/api/auth/login"))) {
            return true;
        }
        if ("GET".equals(request.getMethod()) && path.equals("/api/health")) {
            return true;
        }

        /* 解析 Bearer token */
        String header = request.getHeader("Authorization");
        String token = (header != null && header.startsWith("Bearer ")) ? header.substring(7) : null;
        Long userId = SessionManager.userIdOf(token);

        if (userId == null) {
            response.setStatus(401);
            response.setContentType("application/json;charset=UTF-8");
            MAPPER.writeValue(response.getWriter(), Map.of("error", "未登录或会话已失效"));
            return false;
        }

        /* 挂到 request attribute，Controller 取 */
        request.setAttribute("userId", userId);
        return true;
    }
}
