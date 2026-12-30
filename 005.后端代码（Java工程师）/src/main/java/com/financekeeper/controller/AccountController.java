package com.financekeeper.controller;

import com.financekeeper.dto.AccountRequest;
import com.financekeeper.service.AccountService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

/** 账户接口（PRD 3.2.3）：GET/POST /api/accounts | PUT/DELETE /api/accounts/{id} */
@RestController
@RequestMapping("/api/accounts")
public class AccountController {

    private final AccountService accountService;

    public AccountController(AccountService accountService) {
        this.accountService = accountService;
    }

    @GetMapping
    public Map<String, Object> list(HttpServletRequest request) {
        return Map.of("accounts", accountService.list((Long) request.getAttribute("userId")));
    }

    @PostMapping
    public Map<String, Object> add(@Valid @RequestBody AccountRequest req, HttpServletRequest request) {
        return Map.of("account", accountService.add(
                (Long) request.getAttribute("userId"), req.getName(), req.getType(), req.getInitialBalance()));
    }

    @PutMapping("/{id}")
    public Map<String, Object> update(@PathVariable Long id,
                                      @Valid @RequestBody AccountRequest req,
                                      HttpServletRequest request) {
        return Map.of("account", accountService.update(
                (Long) request.getAttribute("userId"), id, req.getName(), req.getType(), req.getInitialBalance()));
    }

    @DeleteMapping("/{id}")
    public Map<String, Object> delete(@PathVariable Long id, HttpServletRequest request) {
        accountService.delete((Long) request.getAttribute("userId"), id);
        return Map.of("ok", true);
    }
}
