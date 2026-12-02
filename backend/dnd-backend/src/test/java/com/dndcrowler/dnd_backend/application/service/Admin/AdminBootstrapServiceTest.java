package com.dndcrowler.dnd_backend.application.service.Admin;

import static org.junit.jupiter.api.Assertions.assertEquals;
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

import com.dndcrowler.dnd_backend.application.port.out.User.UserRepositoryPort;
import com.dndcrowler.dnd_backend.application.service.exception.AdminBootstrapException;
import com.dndcrowler.dnd_backend.domain.model.User.User;
import com.dndcrowler.dnd_backend.domain.model.User.UserRole;
import com.dndcrowler.dnd_backend.domain.model.User.UserStatus;

@ExtendWith(MockitoExtension.class)
class AdminBootstrapServiceTest {
	private static final String EMAIL = "admin@example.com";
	private static final Instant NOW = Instant.parse("2026-01-01T00:00:00Z");

	@Mock
	UserRepositoryPort userRepository;
	@InjectMocks
	AdminBootstrapService service;

	@Test
	void promotesVerifiedActiveUser() {
		when(userRepository.findByEmail(EMAIL))
				.thenReturn(Optional.of(user(UserRole.USER, UserStatus.ACTIVE, NOW)));
		when(userRepository.save(any(User.class)))
				.thenAnswer(invocation -> invocation.getArgument(0));

		service.ensureAdministrator(EMAIL);

		ArgumentCaptor<User> saved = ArgumentCaptor.forClass(User.class);
		verify(userRepository).save(saved.capture());
		assertEquals(UserRole.ADMIN, saved.getValue().role());
		assertEquals(1L, saved.getValue().id());
	}

	@Test
	void isIdempotentForExistingAdministrator() {
		when(userRepository.findByEmail(EMAIL))
				.thenReturn(Optional.of(user(UserRole.ADMIN, UserStatus.ACTIVE, NOW)));

		service.ensureAdministrator(EMAIL);

		verify(userRepository, never()).save(any());
	}

	@Test
	void rejectsMissingAccount() {
		when(userRepository.findByEmail(EMAIL)).thenReturn(Optional.empty());

		assertThrows(
				AdminBootstrapException.class,
				() -> service.ensureAdministrator(EMAIL));
	}

	@Test
	void rejectsBlockedAccount() {
		when(userRepository.findByEmail(EMAIL))
				.thenReturn(Optional.of(user(UserRole.USER, UserStatus.BLOCKED, NOW)));

		assertThrows(
				AdminBootstrapException.class,
				() -> service.ensureAdministrator(EMAIL));
		verify(userRepository, never()).save(any());
	}

	@Test
	void rejectsUnverifiedEmail() {
		when(userRepository.findByEmail(EMAIL))
				.thenReturn(Optional.of(user(UserRole.USER, UserStatus.ACTIVE, null)));

		assertThrows(
				AdminBootstrapException.class,
				() -> service.ensureAdministrator(EMAIL));
		verify(userRepository, never()).save(any());
	}

	private User user(UserRole role, UserStatus status, Instant verifiedAt) {
		return new User(
				1L,
				"admin",
				EMAIL,
				role,
				null,
				status,
				status == UserStatus.BLOCKED ? "reason" : null,
				status == UserStatus.BLOCKED ? NOW : null,
				NOW,
				NOW,
				verifiedAt);
	}
}
