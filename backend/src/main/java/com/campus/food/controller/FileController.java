package com.campus.food.controller;

import com.campus.food.util.UploadStorageUtil;
import com.campus.food.vo.Result;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
@RestController
@RequestMapping("/file")
public class FileController {

    @Value("${upload.path}")
    private String uploadPath;

    @Value("${server.servlet.context-path:}")
    private String contextPath;

    @PostMapping("/upload")
    public Result<String> upload(@RequestParam("file") MultipartFile file) throws IOException {
        return Result.success(UploadStorageUtil.store(file, uploadPath, contextPath));
    }
}
