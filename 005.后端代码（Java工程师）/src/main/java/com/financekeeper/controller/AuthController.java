package com.financekeeper.controller;

import com.financekeeper.dto.LoginRequest;
import com.financekeeper.dto.RegisterRequest;
import com.financekeeper.service.AuthService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

/**
 * 账号接口（PRD 3.2.0），与 Express 版路径/JSON 完全一致
 * POST /api/auth/register | POST /api/auth/login | GET /api/auth/me | PUT /api/auth/avatar
 */
@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final AuthService authService;

    public AuthController(AuthService authService) {
        this.authService = authService;
    }

    public record RegisterBody(RegisterRequest request) {}

    @PostMapping("/register")
    public Map<String, Object> register(@Valid @RequestBody RegisterRequest req) {
        return authService.register(req.getUsername(), req.getPassword());
    }

    @PostMapping("/login")
    public Map<String, Object> login(@Valid @RequestBody LoginRequest req) {
        return authService.login(req.getUsername(), req.getPassword());
    }

    @GetMapping("/me")
    public Map<String, Object> me(HttpServletRequest request) {
        return authService.me((Long) request.getAttribute("userId"));
    }

    @PutMapping("/avatar")
    public Map<String, Object> avatar(@RequestBody Map<String, String> body, HttpServletRequest request) {
        String avatar = body.get("avatar");
        if (avatar == null || !avatar.startsWith("data:image/")) {
            throw new IllegalArgumentException("头像数据无效");
        }
        authService.updateAvatar((Long) request.getAttribute("userId"), avatar);
        return Map.of("ok", true, "avatarUrl", avatar);
    }
}
