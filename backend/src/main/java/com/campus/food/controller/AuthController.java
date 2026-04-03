package com.campus.food.controller;

import com.campus.food.dto.LoginDTO;
import com.campus.food.dto.RegisterDTO;
import com.campus.food.entity.SysUser;
import com.campus.food.service.SysUserService;
import com.campus.food.vo.Result;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/auth")
public class AuthController {

    @Autowired
    private SysUserService sysUserService;

    @PostMapping("/login")
    public Result<Map<String, Object>> login(@RequestBody LoginDTO loginDTO) {
        Map<String, Object> result = sysUserService.login(loginDTO.getUsername(), loginDTO.getPassword());
        return Result.success(result);
    }

    @PostMapping("/register")
    public Result<SysUser> register(@RequestBody RegisterDTO registerDTO) {
        SysUser user = new SysUser();
        user.setUsername(registerDTO.getUsername());
        user.setPassword(registerDTO.getPassword());
        user.setRealName(registerDTO.getRealName());
        user.setPhone(registerDTO.getPhone());
        user.setRole(registerDTO.getRole() != null ? registerDTO.getRole() : "DINER");
        SysUser registered = sysUserService.register(user);
        return Result.success(registered);
    }

    @GetMapping("/info")
    public Result<SysUser> getUserInfo(@RequestHeader("Authorization") String authHeader) {
        // userId is set in SecurityContext by JWT filter
        Long userId = (Long) org.springframework.security.core.context.SecurityContextHolder
                .getContext().getAuthentication().getPrincipal();
        SysUser user = sysUserService.getUserInfo(userId);
        return Result.success(user);
    }
}
