package com.dndcrowler.dnd_backend.application.service.User;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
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

import com.dndcrowler.dnd_backend.application.port.in.command.User.ChangePasswordCommand;
import com.dndcrowler.dnd_backend.application.port.out.Password.PasswordCredentialsRepositoryPort;
import com.dndcrowler.dnd_backend.application.port.out.Password.PasswordHasherPort;
import com.dndcrowler.dnd_backend.application.service.exception.InvalidCurrentPasswordException;
import com.dndcrowler.dnd_backend.application.service.exception.PasswordReuseException;
import com.dndcrowler.dnd_backend.domain.model.Password.PasswordCredentials;

@ExtendWith(MockitoExtension.class)
class ChangePasswordServiceTest {
	@Mock
	PasswordCredentialsRepositoryPort credentialsRepository;
	@Mock
	PasswordHasherPort passwordHasher;
	@InjectMocks
	ChangePasswordService service;

	@Test
	void changesPasswordAfterVerifyingCurrentPassword() {
		PasswordCredentials credentials = credentials();
		ChangePasswordCommand command = command();
		when(credentialsRepository.findByUserIdForUpdate(42L))
				.thenReturn(Optional.of(credentials));
		when(passwordHasher.matches("current123", "old-hash"))
				.thenReturn(true);
		when(passwordHasher.matches("new-password", "old-hash"))
				.thenReturn(false);
		when(passwordHasher.hashPassword("new-password"))
				.thenReturn("new-hash");

		service.changePassword(command);

		ArgumentCaptor<PasswordCredentials> captor =
				ArgumentCaptor.forClass(PasswordCredentials.class);
		verify(credentialsRepository).save(captor.capture());
		assertEquals(42L, captor.getValue().userId());
		assertEquals("new-hash", captor.getValue().passwordHash());
		assertTrue(captor.getValue().passwordChangedAt()
				.isAfter(credentials.passwordChangedAt()));
	}

	@Test
	void rejectsMissingCredentials() {
		when(credentialsRepository.findByUserIdForUpdate(42L))
				.thenReturn(Optional.empty());

		assertThrows(
				InvalidCurrentPasswordException.class,
				() -> service.changePassword(command()));
		verify(credentialsRepository, never()).save(any());
	}

	@Test
	void rejectsWrongCurrentPassword() {
		when(credentialsRepository.findByUserIdForUpdate(42L))
				.thenReturn(Optional.of(credentials()));
		when(passwordHasher.matches("current123", "old-hash"))
				.thenReturn(false);

		assertThrows(
				InvalidCurrentPasswordException.class,
				() -> service.changePassword(command()));
		verify(credentialsRepository, never()).save(any());
	}

	@Test
	void rejectsReusedPassword() {
		when(credentialsRepository.findByUserIdForUpdate(42L))
				.thenReturn(Optional.of(credentials()));
		when(passwordHasher.matches("current123", "old-hash"))
				.thenReturn(true);
		when(passwordHasher.matches("new-password", "old-hash"))
				.thenReturn(true);

		assertThrows(
				PasswordReuseException.class,
				() -> service.changePassword(command()));
		verify(credentialsRepository, never()).save(any());
	}

	private ChangePasswordCommand command() {
		return new ChangePasswordCommand(
				42L,
				"current123",
				"new-password");
	}

	private PasswordCredentials credentials() {
		return new PasswordCredentials(
				42L,
				"old-hash",
				Instant.parse("2026-01-01T10:00:00Z"));
	}
}
