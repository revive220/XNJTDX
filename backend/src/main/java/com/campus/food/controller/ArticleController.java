package com.campus.food.controller;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.baomidou.mybatisplus.core.metadata.IPage;
import com.baomidou.mybatisplus.extension.plugins.pagination.Page;
import com.campus.food.entity.Article;
import com.campus.food.service.ArticleService;
import com.campus.food.vo.Result;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/article")
public class ArticleController {

    @Autowired
    private ArticleService articleService;

    @GetMapping("/list")
    public Result<IPage<Article>> list(
            @RequestParam(defaultValue = "1") Integer pageNum,
            @RequestParam(defaultValue = "10") Integer pageSize,
            @RequestParam(required = false) String type) {
        LambdaQueryWrapper<Article> wrapper = new LambdaQueryWrapper<>();
        if (type != null && !type.isEmpty()) wrapper.eq(Article::getType, type);
        wrapper.eq(Article::getStatus, 1).orderByDesc(Article::getCreateTime);
        return Result.success(articleService.page(new Page<>(pageNum, pageSize), wrapper));
    }

    @GetMapping("/{id}")
    public Result<Article> detail(@PathVariable Long id) {
        Article article = articleService.getById(id);
        if (article != null) {
            article.setViewCount(article.getViewCount() + 1);
            articleService.updateById(article);
        }
        return Result.success(article);
    }

    @PostMapping
    public Result<Article> save(@RequestBody Article article) {
        articleService.save(article);
        return Result.success(article);
    }

    @PutMapping
    public Result<?> update(@RequestBody Article article) {
        articleService.updateById(article);
        return Result.success();
    }

    @DeleteMapping("/{id}")
    public Result<?> delete(@PathVariable Long id) {
        articleService.removeById(id);
        return Result.success();
    }
}
