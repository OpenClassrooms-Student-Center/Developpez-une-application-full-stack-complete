package com.openclassrooms.mddapi.dto.user;

import com.openclassrooms.mddapi.validation.NullOrBlankOrStrongPassword;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;

public record UpdateUserProfileRequest(
        @NotBlank @Email String email,
        @NotBlank String username,
        @NullOrBlankOrStrongPassword String password) {
}
