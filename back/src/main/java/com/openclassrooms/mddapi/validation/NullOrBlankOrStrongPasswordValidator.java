package com.openclassrooms.mddapi.validation;

import java.util.regex.Pattern;

import jakarta.validation.ConstraintValidator;
import jakarta.validation.ConstraintValidatorContext;

public class NullOrBlankOrStrongPasswordValidator implements ConstraintValidator<NullOrBlankOrStrongPassword, String> {

    private static final Pattern STRONG_PASSWORD_PATTERN = Pattern.compile(
            "^(?=.*[a-z])(?=.*[A-Z])(?=.*[0-9])(?=.*[^A-Za-z0-9]).{8,}$");

    @Override
    public boolean isValid(String value, ConstraintValidatorContext context) {
        return value == null || value.isBlank() || STRONG_PASSWORD_PATTERN.matcher(value).matches();
    }
}
