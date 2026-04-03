package com.campus.food.config;

import com.campus.food.entity.OperationLog;
import com.campus.food.entity.SysUser;
import com.campus.food.service.OperationLogService;
import com.campus.food.service.SysUserService;
import com.campus.food.util.JwtUtil;
import org.aspectj.lang.ProceedingJoinPoint;
import org.aspectj.lang.annotation.Around;
import org.aspectj.lang.annotation.Aspect;
import org.aspectj.lang.annotation.Pointcut;
import org.aspectj.lang.reflect.MethodSignature;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;
import org.springframework.util.StringUtils;
import org.springframework.web.context.request.RequestContextHolder;
import org.springframework.web.context.request.ServletRequestAttributes;

import javax.servlet.http.HttpServletRequest;
import java.util.Arrays;
import java.util.Date;

@Aspect
@Component
public class OperationLogAspect {

    @Autowired
    private OperationLogService operationLogService;

    @Autowired
    private SysUserService sysUserService;

    @Autowired
    private JwtUtil jwtUtil;

    @Pointcut("execution(* com.campus.food.controller.*.save*(..)) || " +
            "execution(* com.campus.food.controller.*.update*(..)) || " +
            "execution(* com.campus.food.controller.*.delete*(..)) || " +
            "execution(* com.campus.food.controller.*.create*(..)) || " +
            "execution(* com.campus.food.controller.*.destroy*(..)) || " +
            "execution(* com.campus.food.controller.*.handle*(..)) || " +
            "execution(* com.campus.food.controller.*.toggle*(..)) || " +
            "execution(* com.campus.food.controller.*.register*(..)) || " +
            "execution(* com.campus.food.controller.*.login*(..))")
    public void logPointcut() {}

    @Around("logPointcut()")
    public Object around(ProceedingJoinPoint joinPoint) throws Throwable {
        Object result = joinPoint.proceed();

        try {
            OperationLog log = new OperationLog();

            ServletRequestAttributes attributes =
                    (ServletRequestAttributes) RequestContextHolder.getRequestAttributes();
            HttpServletRequest request = attributes != null ? attributes.getRequest() : null;

            fillOperatorInfo(log, request);
            if (request != null) {
                log.setIp(getClientIp(request));
            }

            MethodSignature signature = (MethodSignature) joinPoint.getSignature();
            String className = signature.getDeclaringType().getSimpleName();
            String methodName = signature.getName();

            log.setModule(getModuleName(className));
            log.setAction(getActionName(methodName));
            log.setMethod(className + "." + methodName);

            String params = Arrays.toString(joinPoint.getArgs());
            if (params.length() > 500) {
                params = params.substring(0, 500) + "...";
            }
            log.setParams(params);
            log.setCreateTime(new Date());

            operationLogService.save(log);
        } catch (Exception ignored) {
            // Logging failure must not break business flow.
        }

        return result;
    }

    private void fillOperatorInfo(OperationLog log, HttpServletRequest request) {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth != null && auth.getPrincipal() instanceof Long) {
            Long userId = (Long) auth.getPrincipal();
            log.setUserId(userId);
            SysUser user = sysUserService.getById(userId);
            if (user != null) {
                log.setUsername(user.getUsername());
                return;
            }
        }

        if (request == null) {
            return;
        }
        String token = extractToken(request);
        if (!StringUtils.hasText(token) || !jwtUtil.validateToken(token)) {
            return;
        }
        log.setUserId(jwtUtil.getUserId(token));
        log.setUsername(jwtUtil.getUsername(token));
    }

    private String extractToken(HttpServletRequest request) {
        String header = request.getHeader("Authorization");
        if (StringUtils.hasText(header) && header.startsWith("Bearer ")) {
            return header.substring(7);
        }
        return null;
    }

    private String getModuleName(String className) {
        if (className.contains("Auth")) return "认证管理";
        if (className.contains("SysUser")) return "用户管理";
        if (className.contains("Dish")) return "菜品管理";
        if (className.contains("CanteenWindow")) return "窗口管理";
        if (className.contains("MealTime")) return "餐次管理";
        if (className.contains("SampleRecord")) return "留样管理";
        if (className.contains("SampleDestroy")) return "留样销毁";
        if (className.contains("SampleRule")) return "规则管理";
        if (className.contains("Feedback")) return "反馈管理";
        if (className.contains("Article")) return "文章管理";
        if (className.contains("File")) return "文件管理";
        if (className.contains("OperationLog")) return "日志管理";
        return "系统操作";
    }

    private String getActionName(String methodName) {
        if (methodName.startsWith("login")) return "用户登录";
        if (methodName.startsWith("register")) return "用户注册";
        if (methodName.startsWith("save") || methodName.startsWith("create")) return "新增数据";
        if (methodName.startsWith("update")) return "更新数据";
        if (methodName.startsWith("delete")) return "删除数据";
        if (methodName.startsWith("destroy")) return "留样销毁";
        if (methodName.startsWith("handle")) return "处理反馈";
        if (methodName.startsWith("toggle")) return "切换状态";
        return methodName;
    }

    private String getClientIp(HttpServletRequest request) {
        String ip = request.getHeader("X-Forwarded-For");
        if (!StringUtils.hasText(ip) || "unknown".equalsIgnoreCase(ip)) {
            ip = request.getHeader("X-Real-IP");
        }
        if (!StringUtils.hasText(ip) || "unknown".equalsIgnoreCase(ip)) {
            ip = request.getRemoteAddr();
        }
        if (ip != null && ip.contains(",")) {
            ip = ip.split(",")[0].trim();
        }
        return ip;
    }
}
