package com.openclassrooms.mddapi.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.crypto.password.PasswordEncoder;

import com.openclassrooms.mddapi.dto.user.UpdateUserProfileRequest;
import com.openclassrooms.mddapi.dto.user.UpdatedUserProfileResponse;
import com.openclassrooms.mddapi.dto.user.UserProfileResponse;
import com.openclassrooms.mddapi.exception.EmailAlreadyUsedException;
import com.openclassrooms.mddapi.exception.UserNotFoundException;
import com.openclassrooms.mddapi.exception.UsernameAlreadyUsedException;
import com.openclassrooms.mddapi.model.User;
import com.openclassrooms.mddapi.repository.UserRepository;
import com.openclassrooms.mddapi.security.JwtService;
import com.openclassrooms.mddapi.security.SecurityCurrentUserProvider;

import java.util.Optional;

@ExtendWith(MockitoExtension.class)
class UserServiceTest {

    @Mock
    private UserRepository userRepository;

    @Mock
    private SecurityCurrentUserProvider currentUserProvider;

    @Mock
    private PasswordEncoder passwordEncoder;

    @Mock
    private JwtService jwtService;

    @InjectMocks
    private UserService userService;

    private User userWithId(Long id, String email, String username, String password) {
        User user = new User(email, username, password);
        user.setId(id);
        return user;
    }

    @Test
    void profile_shouldReturnUserProfileForCurrentUser() {
        User user = userWithId(1L, "john@doe.com", "johndoe", "pass");

        when(currentUserProvider.currentUserId()).thenReturn(1L);
        when(userRepository.findById(1L)).thenReturn(Optional.of(user));

        UserProfileResponse response = userService.profile();

        assertThat(response.id()).isEqualTo(1L);
        assertThat(response.email()).isEqualTo("john@doe.com");
        assertThat(response.username()).isEqualTo("johndoe");
    }

    @Test
    void profile_shouldThrowWhenCurrentUserNotFound() {
        when(currentUserProvider.currentUserId()).thenReturn(99L);
        when(userRepository.findById(99L)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> userService.profile())
                .isInstanceOf(UserNotFoundException.class);
    }

    @Test
    void update_shouldUpdateUserAndReturnToken() {
        User user = userWithId(1L, "old@doe.com", "oldname", "oldpass");

        UpdateUserProfileRequest request = new UpdateUserProfileRequest("new@doe.com", "newname", null);

        when(currentUserProvider.currentUserId()).thenReturn(1L);
        when(userRepository.findById(1L)).thenReturn(Optional.of(user));
        when(userRepository.existsByEmailAndIdNot("new@doe.com", 1L)).thenReturn(false);
        when(userRepository.existsByUsernameAndIdNot("newname", 1L)).thenReturn(false);
        when(userRepository.save(any(User.class))).thenAnswer(invocation -> invocation.getArgument(0));
        when(jwtService.generateToken("new@doe.com")).thenReturn("jwt-token");

        UpdatedUserProfileResponse response = userService.update(request);

        assertThat(response.id()).isEqualTo(1L);
        assertThat(response.email()).isEqualTo("new@doe.com");
        assertThat(response.username()).isEqualTo("newname");
        assertThat(response.token()).isEqualTo("jwt-token");
        verify(jwtService).generateToken("new@doe.com");
    }

    @Test
    void update_shouldThrowWhenEmailAlreadyUsedByAnotherUser() {
        User user = userWithId(1L, "old@doe.com", "johndoe", "pass");

        UpdateUserProfileRequest request = new UpdateUserProfileRequest("taken@doe.com", "johndoe", null);

        when(currentUserProvider.currentUserId()).thenReturn(1L);
        when(userRepository.findById(1L)).thenReturn(Optional.of(user));
        when(userRepository.existsByEmailAndIdNot("taken@doe.com", 1L)).thenReturn(true);

        assertThatThrownBy(() -> userService.update(request))
                .isInstanceOf(EmailAlreadyUsedException.class);
    }

    @Test
    void update_shouldThrowWhenUsernameAlreadyUsedByAnotherUser() {
        User user = userWithId(1L, "john@doe.com", "oldname", "pass");

        UpdateUserProfileRequest request = new UpdateUserProfileRequest("john@doe.com", "taken", null);

        when(currentUserProvider.currentUserId()).thenReturn(1L);
        when(userRepository.findById(1L)).thenReturn(Optional.of(user));
        when(userRepository.existsByUsernameAndIdNot("taken", 1L)).thenReturn(true);

        assertThatThrownBy(() -> userService.update(request))
                .isInstanceOf(UsernameAlreadyUsedException.class);
    }

    @Test
    void update_shouldNotCheckEmailUniquenessIfEmailUnchanged() {
        User user = userWithId(1L, "john@doe.com", "oldname", "pass");

        UpdateUserProfileRequest request = new UpdateUserProfileRequest("john@doe.com", "newname", null);

        when(currentUserProvider.currentUserId()).thenReturn(1L);
        when(userRepository.findById(1L)).thenReturn(Optional.of(user));
        when(userRepository.existsByUsernameAndIdNot("newname", 1L)).thenReturn(false);
        when(userRepository.save(any(User.class))).thenAnswer(invocation -> invocation.getArgument(0));
        when(jwtService.generateToken("john@doe.com")).thenReturn("token");

        userService.update(request);

        verify(userRepository).existsByUsernameAndIdNot("newname", 1L);
    }

    @Test
    void update_shouldNotCheckUsernameUniquenessIfUsernameUnchanged() {
        User user = userWithId(1L, "old@doe.com", "johndoe", "pass");

        UpdateUserProfileRequest request = new UpdateUserProfileRequest("new@doe.com", "johndoe", null);

        when(currentUserProvider.currentUserId()).thenReturn(1L);
        when(userRepository.findById(1L)).thenReturn(Optional.of(user));
        when(userRepository.existsByEmailAndIdNot("new@doe.com", 1L)).thenReturn(false);
        when(userRepository.save(any(User.class))).thenAnswer(invocation -> invocation.getArgument(0));
        when(jwtService.generateToken("new@doe.com")).thenReturn("token");

        userService.update(request);

        verify(userRepository).existsByEmailAndIdNot("new@doe.com", 1L);
    }

    @Test
    void update_shouldEncodePasswordWhenProvided() {
        User user = userWithId(1L, "john@doe.com", "johndoe", "oldpass");

        UpdateUserProfileRequest request = new UpdateUserProfileRequest("john@doe.com", "johndoe", "newpass");

        when(currentUserProvider.currentUserId()).thenReturn(1L);
        when(userRepository.findById(1L)).thenReturn(Optional.of(user));
        when(passwordEncoder.encode("newpass")).thenReturn("encoded-newpass");
        when(userRepository.save(any(User.class))).thenAnswer(invocation -> invocation.getArgument(0));
        when(jwtService.generateToken("john@doe.com")).thenReturn("token");

        userService.update(request);

        ArgumentCaptor<User> captor = ArgumentCaptor.forClass(User.class);
        verify(userRepository).save(captor.capture());
        assertThat(captor.getValue().getPassword()).isEqualTo("encoded-newpass");
        verify(passwordEncoder).encode("newpass");
    }

    @Test
    void update_shouldNotChangePasswordWhenBlank() {
        User user = userWithId(1L, "john@doe.com", "johndoe", "oldpass");

        UpdateUserProfileRequest request = new UpdateUserProfileRequest("john@doe.com", "johndoe", "   ");

        when(currentUserProvider.currentUserId()).thenReturn(1L);
        when(userRepository.findById(1L)).thenReturn(Optional.of(user));
        when(userRepository.save(any(User.class))).thenAnswer(invocation -> invocation.getArgument(0));
        when(jwtService.generateToken("john@doe.com")).thenReturn("token");

        userService.update(request);

        ArgumentCaptor<User> captor = ArgumentCaptor.forClass(User.class);
        verify(userRepository).save(captor.capture());
        assertThat(captor.getValue().getPassword()).isEqualTo("oldpass");
    }

    @Test
    void update_shouldThrowWhenCurrentUserNotFound() {
        UpdateUserProfileRequest request = new UpdateUserProfileRequest("new@doe.com", "newname", null);

        when(currentUserProvider.currentUserId()).thenReturn(77L);
        when(userRepository.findById(77L)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> userService.update(request))
                .isInstanceOf(UserNotFoundException.class);
    }
}
