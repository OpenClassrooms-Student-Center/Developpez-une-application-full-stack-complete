package com.openclassrooms.mddapi.dto.auth;

import com.openclassrooms.mddapi.validation.NullOrBlankOrStrongPassword;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;

public record RegisterRequest(
        @NotBlank @Email String email,
        @NotBlank String username,
        @NotBlank @NullOrBlankOrStrongPassword String password) {
}
