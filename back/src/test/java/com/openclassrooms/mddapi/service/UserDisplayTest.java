package com.openclassrooms.mddapi.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.when;

import java.util.List;
import java.util.Map;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import com.openclassrooms.mddapi.model.User;
import com.openclassrooms.mddapi.repository.UserRepository;

@ExtendWith(MockitoExtension.class)
class UserDisplayTest {

    @Mock
    private UserRepository userRepository;

    @InjectMocks
    private UserDisplay userDisplay;

    @Test
    void usernamesOf_withDuplicateUserIds_keepsFirst() {
        User user = new User("mail@test.com", "username", "pass");
        user.setId(1L);

        when(userRepository.findAllById(List.of(1L, 1L))).thenReturn(List.of(user, user));

        Map<Long, String> result = userDisplay.usernamesOf(List.of(1L, 1L));

        assertThat(result).hasSize(1);
        assertThat(result.get(1L)).isEqualTo("username");
    }
}
