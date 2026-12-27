package com.sunfeax.citeria.dto.auth;

import com.sunfeax.citeria.enums.UserType;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

public record GoogleRegisterRequestDto(
    @NotBlank(message = "Google credential is required")
    String credential,

    @NotNull(message = "Account type is required")
    UserType type
) {}
