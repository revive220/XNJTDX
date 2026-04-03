package com.campus.food.service;

import com.baomidou.mybatisplus.extension.service.IService;
import com.campus.food.entity.SysUser;

import java.util.Map;

public interface SysUserService extends IService<SysUser> {

    /**
     * 用户登录
     * @param username 用户名
     * @param password 密码
     * @return 包含token和用户信息的Map
     */
    Map<String, Object> login(String username, String password);

    /**
     * 用户注册
     * @param sysUser 用户信息
     * @return 注册成功的用户
     */
    SysUser register(SysUser sysUser);

    /**
     * 获取用户信息
     * @param id 用户ID
     * @return 用户信息
     */
    SysUser getUserInfo(Long id);
}
