package com.campus.food.util;

import org.springframework.util.StringUtils;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.text.SimpleDateFormat;
import java.util.Date;
import java.util.UUID;

public final class UploadStorageUtil {

    private UploadStorageUtil() {
    }

    public static String store(MultipartFile file, String rawUploadPath, String contextPath) throws IOException {
        String dateDir = new SimpleDateFormat("yyyyMMdd").format(new Date());
        Path uploadRoot = resolveUploadRoot(rawUploadPath);
        Path targetDir = uploadRoot.resolve(dateDir).normalize().toAbsolutePath();
        Files.createDirectories(targetDir);

        String originalName = file.getOriginalFilename();
        String ext = "";
        if (StringUtils.hasText(originalName) && originalName.contains(".")) {
            ext = originalName.substring(originalName.lastIndexOf("."));
        }

        String fileName = UUID.randomUUID().toString().replace("-", "") + ext;
        Path targetFile = targetDir.resolve(fileName).normalize().toAbsolutePath();
        file.transferTo(targetFile);
        return normalizeContextPath(contextPath) + "/upload/" + dateDir + "/" + fileName;
    }

    public static String resolveResourceLocation(String rawUploadPath) {
        Path uploadRoot = resolveUploadRoot(rawUploadPath);
        String location = uploadRoot.toUri().toString();
        return location.endsWith("/") ? location : location + "/";
    }

    private static Path resolveUploadRoot(String rawUploadPath) {
        Path configured = Paths.get(rawUploadPath == null ? "uploads" : rawUploadPath);
        if (!configured.isAbsolute()) {
            configured = Paths.get(System.getProperty("user.dir")).resolve(configured);
        }
        return configured.normalize().toAbsolutePath();
    }

    private static String normalizeContextPath(String contextPath) {
        if (!StringUtils.hasText(contextPath) || "/".equals(contextPath.trim())) {
            return "";
        }
        String value = contextPath.trim();
        if (!value.startsWith("/")) {
            value = "/" + value;
        }
        if (value.endsWith("/")) {
            value = value.substring(0, value.length() - 1);
        }
        return value;
    }
}
