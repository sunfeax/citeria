package com.sunfeax.citeria.dto.auth;

import com.sunfeax.citeria.enums.UserType;

import jakarta.validation.constraints.NotNull;

public record DemoLoginRequestDto(
    @NotNull(message = "Account type is required")
    UserType type
) {}
