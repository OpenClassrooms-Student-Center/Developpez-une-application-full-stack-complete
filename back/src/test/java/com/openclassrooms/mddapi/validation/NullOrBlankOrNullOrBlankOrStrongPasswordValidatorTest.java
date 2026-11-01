package com.openclassrooms.mddapi.validation;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;

class NullOrBlankOrNullOrBlankOrStrongPasswordValidatorTest {

    private final NullOrBlankOrStrongPasswordValidator validator = new NullOrBlankOrStrongPasswordValidator();

    @Test
    void shouldAcceptNullBecausePasswordIsOptionalOnProfileUpdate() {
        assertThat(validator.isValid(null, null)).isTrue();
    }

    @ParameterizedTest
    @ValueSource(strings = { "", "   " })
    void shouldAcceptBlankBecausePasswordIsOptionalOnProfileUpdate(String password) {
        assertThat(validator.isValid(password, null)).isTrue();
    }

    @ParameterizedTest
    @ValueSource(strings = { "Ab1!", "abcdef1!", "ABCDEF1!", "Abcdefg!", "Abcdef12" })
    void shouldRejectWeakPasswords(String password) {
        assertThat(validator.isValid(password, null)).isFalse();
    }

    @Test
    void shouldAcceptStrongPassword() {
        assertThat(validator.isValid("Password123!", null)).isTrue();
    }
}
