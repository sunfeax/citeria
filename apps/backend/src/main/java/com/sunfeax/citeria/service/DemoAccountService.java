package com.sunfeax.citeria.service;

import java.util.UUID;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.sunfeax.citeria.entity.UserEntity;
import com.sunfeax.citeria.enums.AccountKind;
import com.sunfeax.citeria.enums.UserType;
import com.sunfeax.citeria.exception.FeatureUnavailableException;
import com.sunfeax.citeria.exception.ForbiddenException;
import com.sunfeax.citeria.repository.UserRepository;
import com.sunfeax.citeria.security.CurrentUserProvider;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class DemoAccountService {

    private final UserRepository userRepository;
    private final CurrentUserProvider currentUserProvider;
    private final DemoDataSeeder demoDataSeeder;

    @Value("${app.demo.enabled:false}")
    private boolean enabled;

    @Value("${app.demo.maxAccounts:300}")
    private long maxAccounts;

    @Transactional
    public UserEntity create(UserType type) {
        return create(type, UUID.randomUUID());
    }

    @Transactional
    public UserEntity switchRole() {
        UserEntity current = currentUserProvider.getCurrentUser();
        if (current.getKind() != AccountKind.DEMO) {
            throw new ForbiddenException("Only demo accounts can switch roles");
        }

        UserType target = current.getType() == UserType.CLIENT ? UserType.SPECIALIST : UserType.CLIENT;
        userRepository.lockDemoCreation();
        return userRepository.findByDemoGroupAndType(current.getDemoGroup(), target)
            .map(this::reactivate)
            .orElseGet(() -> create(target, current.getDemoGroup()));
    }

    private UserEntity reactivate(UserEntity user) {
        user.setActive(true);
        return user;
    }

    private UserEntity create(UserType type, UUID demoGroup) {
        if (!enabled) {
            throw new FeatureUnavailableException("Demo accounts are not available.");
        }

        userRepository.lockDemoCreation();
        if (userRepository.countByKind(AccountKind.DEMO) >= maxAccounts) {
            throw new FeatureUnavailableException(
                "All demo accounts are in use right now. Sign up instead, it takes a minute."
            );
        }

        UserEntity user = new UserEntity();
        user.setFirstName(type == UserType.CLIENT ? "Alex" : "Robin");
        user.setLastName("Morgan");
        user.setEmail(type.name().toLowerCase() + "-" + demoGroup.toString().substring(0, 13) + "@demo.citeria.test");
        user.setType(type);
        user.setKind(AccountKind.DEMO);
        user.setDemoGroup(demoGroup);
        UserEntity saved = userRepository.save(user);

        if (type == UserType.CLIENT) {
            demoDataSeeder.seedClient(saved);
        } else {
            demoDataSeeder.seedSpecialist(saved);
        }
        return saved;
    }
}
