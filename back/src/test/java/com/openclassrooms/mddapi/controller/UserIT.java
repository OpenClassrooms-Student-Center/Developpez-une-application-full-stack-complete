package com.openclassrooms.mddapi.controller;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.Test;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;

import com.openclassrooms.mddapi.model.User;
import com.openclassrooms.mddapi.support.BaseIntegrationTest;

class UserIT extends BaseIntegrationTest {

    private static final String EMAIL = "user@example.com";
    private static final String USERNAME = "testuser";
    private static final String NEW_PASSWORD = "NewPassword1!";
    private static final String WEAK_PASSWORD = "weakpassword";

    @Test
    void update_whenValidPassword_updatesEncodedPassword() throws Exception {
        userRepository.save(newUser(EMAIL, USERNAME, PASSWORD));
        String token = loginToken(EMAIL, PASSWORD);

        mockMvc.perform(put("/api/users/me")
                        .header(HttpHeaders.AUTHORIZATION, bearer(token))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(updateBody(EMAIL, USERNAME, NEW_PASSWORD)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.email").value(EMAIL))
                .andExpect(jsonPath("$.username").value(USERNAME))
                .andExpect(jsonPath("$.token").isNotEmpty());

        User updated = userRepository.findByEmail(EMAIL).orElseThrow();
        assertThat(passwordEncoder.matches(NEW_PASSWORD, updated.getPassword())).isTrue();
        assertThat(passwordEncoder.matches(PASSWORD, updated.getPassword())).isFalse();
    }

    @Test
    void update_whenWeakPassword_returnsBadRequestAndKeepsPassword() throws Exception {
        userRepository.save(newUser(EMAIL, USERNAME, PASSWORD));
        String token = loginToken(EMAIL, PASSWORD);

        mockMvc.perform(put("/api/users/me")
                        .header(HttpHeaders.AUTHORIZATION, bearer(token))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(updateBody(EMAIL, USERNAME, WEAK_PASSWORD)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("Validation failed"));

        User unchanged = userRepository.findByEmail(EMAIL).orElseThrow();
        assertThat(passwordEncoder.matches(PASSWORD, unchanged.getPassword())).isTrue();
        assertThat(passwordEncoder.matches(WEAK_PASSWORD, unchanged.getPassword())).isFalse();
    }

    @Test
    void update_whenPasswordOmitted_keepsPassword() throws Exception {
        userRepository.save(newUser(EMAIL, USERNAME, PASSWORD));
        String token = loginToken(EMAIL, PASSWORD);

        mockMvc.perform(put("/api/users/me")
                        .header(HttpHeaders.AUTHORIZATION, bearer(token))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(updateBodyWithoutPassword(EMAIL, USERNAME)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.token").isNotEmpty());

        User unchanged = userRepository.findByEmail(EMAIL).orElseThrow();
        assertThat(passwordEncoder.matches(PASSWORD, unchanged.getPassword())).isTrue();
    }

    @Test
    void getProfile_shouldReturnCurrentUserProfile() throws Exception {
        User saved = userRepository.save(newUser(EMAIL, USERNAME, PASSWORD));
        String token = loginToken(EMAIL, PASSWORD);

        mockMvc.perform(get("/api/users/me")
                        .header(HttpHeaders.AUTHORIZATION, bearer(token)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(saved.getId()))
                .andExpect(jsonPath("$.email").value(saved.getEmail()))
                .andExpect(jsonPath("$.username").value(saved.getUsername()));
    }

    private String updateBody(String email, String username, String password) {
        return """
                {"email":"%s","username":"%s","password":"%s"}
                """.formatted(email, username, password);
    }

    private String updateBodyWithoutPassword(String email, String username) {
        return """
                {"email":"%s","username":"%s"}
                """.formatted(email, username);
    }
}
