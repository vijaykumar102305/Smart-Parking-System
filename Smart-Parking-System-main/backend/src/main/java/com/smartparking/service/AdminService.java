package com.smartparking.service;

import com.smartparking.model.Admin;
import com.smartparking.repository.AdminRepository;
import jakarta.annotation.PostConstruct;
import org.springframework.stereotype.Service;

import java.util.Optional;

@Service
public class AdminService {

    private final AdminRepository adminRepository;

    public AdminService(AdminRepository adminRepository) {
        this.adminRepository = adminRepository;
    }

    @PostConstruct
    public void init() {
        // Seed default admin if not already present
        if (!adminRepository.existsByUsernameIgnoreCase("admin")) {
            Admin defaultAdmin = new Admin("admin", "admin123");
            adminRepository.save(defaultAdmin);
        }
    }

    public Admin register(String username, String password) {
        if (adminRepository.existsByUsernameIgnoreCase(username)) {
            return null; // already exists
        }
        Admin admin = new Admin(username, password);
        return adminRepository.save(admin);
    }

    public Admin login(String username, String password) {
        Optional<Admin> adminOpt = adminRepository.findByUsernameIgnoreCase(username);
        if (adminOpt.isEmpty()) return null;
        Admin admin = adminOpt.get();
        if (!admin.getPassword().equals(password)) return null;
        return admin;
    }
}
