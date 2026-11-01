package com.openclassrooms.mddapi.exception;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;
import org.springframework.dao.DataIntegrityViolationException;

import com.openclassrooms.mddapi.dto.ApiError;

class GlobalExceptionHandlerTest {

    private final GlobalExceptionHandler handler = new GlobalExceptionHandler();

    @Test
    void handleUserNotFound_shouldReturn404() {
        UserNotFoundException ex = new UserNotFoundException(42L);
        ApiError error = handler.handleUserNotFound(ex);

        assertThat(error.status()).isEqualTo(404);
        assertThat(error.message()).isEqualTo("User not found");
    }

    @Test
    void handleDataIntegrityViolation_shouldReturn409() {
        Exception cause = new RuntimeException("Duplicate entry for key 'UK_users_email'");
        DataIntegrityViolationException ex = new DataIntegrityViolationException("could not execute statement", cause);
        ApiError error = handler.handleDataIntegrityViolation(ex);

        assertThat(error.status()).isEqualTo(409);
        assertThat(error.message()).isEqualTo("Resource conflict");
    }
}
