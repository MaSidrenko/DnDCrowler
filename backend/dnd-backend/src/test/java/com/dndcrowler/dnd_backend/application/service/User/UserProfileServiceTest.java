package com.dndcrowler.dnd_backend.application.service.User;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertSame;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.time.Instant;
import java.util.Optional;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import com.dndcrowler.dnd_backend.application.port.in.command.User.UpdateProfileCommand;
import com.dndcrowler.dnd_backend.application.port.out.User.UserRepositoryPort;
import com.dndcrowler.dnd_backend.application.service.exception.UserNotFoundException;
import com.dndcrowler.dnd_backend.domain.model.User.User;
import com.dndcrowler.dnd_backend.domain.model.User.UserRole;

@ExtendWith(MockitoExtension.class)
class UserProfileServiceTest {
	private static final Long USER_ID = 42L;

	@Mock
	UserRepositoryPort userRepository;

	@InjectMocks
	UserProfileService service;

	@Test
	void returnsCurrentUserProfile() {
		User user = user("alice", "users/42/avatar.png");
		when(userRepository.findById(USER_ID))
				.thenReturn(Optional.of(user));

		assertSame(user, service.getMyProfile(USER_ID));
		verify(userRepository).findById(USER_ID);
	}

	@Test
	void rejectsReadingMissingUser() {
		when(userRepository.findById(USER_ID))
				.thenReturn(Optional.empty());

		assertThrows(
				UserNotFoundException.class,
				() -> service.getMyProfile(USER_ID));
	}

	@Test
	void updatesOnlyUsernameAndPreservesProfileIdentity() {
		User existing = user("alice", "users/42/avatar.png");
		when(userRepository.findById(USER_ID))
				.thenReturn(Optional.of(existing));
		when(userRepository.save(any(User.class)))
				.thenAnswer(invocation -> invocation.getArgument(0));

		User result = service.updateMyProfile(
				new UpdateProfileCommand(USER_ID, "aria"));

		ArgumentCaptor<User> captor = ArgumentCaptor.forClass(User.class);
		verify(userRepository).save(captor.capture());
		User saved = captor.getValue();
		assertSame(saved, result);
		assertEquals(USER_ID, saved.id());
		assertEquals("aria", saved.username());
		assertEquals(existing.email(), saved.email());
		assertEquals(existing.role(), saved.role());
		assertEquals(existing.avatarKey(), saved.avatarKey());
		assertEquals(existing.createdAt(), saved.createdAt());
		assertEquals(existing.emailVerifiedAt(), saved.emailVerifiedAt());
	}

	@Test
	void rejectsUpdatingMissingUser() {
		when(userRepository.findById(USER_ID))
				.thenReturn(Optional.empty());

		assertThrows(
				UserNotFoundException.class,
				() -> service.updateMyProfile(
						new UpdateProfileCommand(USER_ID, "aria")));
		verify(userRepository, never()).save(any());
	}

	private User user(String username, String avatarKey) {
		Instant createdAt = Instant.parse("2026-01-01T10:00:00Z");
		Instant updatedAt = Instant.parse("2026-01-02T10:00:00Z");
		Instant verifiedAt = Instant.parse("2026-01-01T11:00:00Z");
		return new User(
				USER_ID,
				username,
				"alice@example.com",
				UserRole.USER,
				avatarKey,
				createdAt,
				updatedAt,
				verifiedAt);
	}
}
