package com.salonflow.security;

import com.salonflow.domain.AdminUser;
import com.salonflow.repository.AdminUserRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

@Component
public class DataInitializer implements CommandLineRunner {

    private final AdminUserRepository adminUserRepository;
    private final PasswordEncoder passwordEncoder;
    private final String defaultEmail;
    private final String defaultPassword;
    private final String defaultName;

    public DataInitializer(
            AdminUserRepository adminUserRepository,
            PasswordEncoder passwordEncoder,
            @Value("${app.admin.default-email}") String defaultEmail,
            @Value("${app.admin.default-password}") String defaultPassword,
            @Value("${app.admin.default-name}") String defaultName) {
        this.adminUserRepository = adminUserRepository;
        this.passwordEncoder = passwordEncoder;
        this.defaultEmail = defaultEmail;
        this.defaultPassword = defaultPassword;
        this.defaultName = defaultName;
    }

    @Override
    public void run(String... args) {
        if (adminUserRepository.count() == 0) {
            AdminUser admin = new AdminUser(
                    defaultEmail,
                    passwordEncoder.encode(defaultPassword),
                    defaultName,
                    "ROLE_ADMIN"
            );
            adminUserRepository.save(admin);
        }
    }
}
