package com.hometogether.finance.service;

import com.hometogether.finance.entity.FinanceCategory;
import com.hometogether.finance.repository.FinanceCategoryRepository;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Component
public class FinanceCategorySeeder implements ApplicationRunner {

    private final FinanceCategoryRepository categoryRepository;

    public FinanceCategorySeeder(FinanceCategoryRepository categoryRepository) {
        this.categoryRepository = categoryRepository;
    }

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        if (categoryRepository.existsBySource("SYSTEM")) {
            return;
        }
        List<FinanceCategory> defaults = List.of(
            systemCat("Lương", "INCOME", "briefcase"),
            systemCat("Thưởng", "INCOME", "gift"),
            systemCat("Thu nhập khác", "INCOME", "coins"),
            systemCat("Ăn uống", "EXPENSE", "utensils"),
            systemCat("Điện nước & Sinh hoạt", "EXPENSE", "zap"),
            systemCat("Học tập", "EXPENSE", "book-open"),
            systemCat("Y tế & Sức khỏe", "EXPENSE", "heart-pulse"),
            systemCat("Mua sắm", "EXPENSE", "shopping-bag"),
            systemCat("Chi tiêu khác", "EXPENSE", "receipt")
        );
        categoryRepository.saveAll(defaults);
    }

    private FinanceCategory systemCat(String name, String type, String icon) {
        FinanceCategory c = new FinanceCategory();
        c.setName(name);
        c.setType(type);
        c.setSource("SYSTEM");
        c.setIcon(icon);
        c.setActive(true);
        return c;
    }
}
