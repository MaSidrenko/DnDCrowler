package com.dndcrowler.dnd_backend.application.service.User;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

import java.time.Instant;
import java.util.Optional;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import com.dndcrowler.dnd_backend.application.port.in.command.User.ConfirmPasswordResetCommand;
import com.dndcrowler.dnd_backend.application.port.out.Email.VerificationCodeHasherPort;
import com.dndcrowler.dnd_backend.application.port.out.Password.PasswordCredentialsRepositoryPort;
import com.dndcrowler.dnd_backend.application.port.out.Password.PasswordHasherPort;
import com.dndcrowler.dnd_backend.application.port.out.Password.PasswordResetTokenRepositoryPort;
import com.dndcrowler.dnd_backend.application.port.out.User.UserRepositoryPort;
import com.dndcrowler.dnd_backend.application.service.exception.PasswordReuseException;
import com.dndcrowler.dnd_backend.domain.model.Password.PasswordCredentials;
import com.dndcrowler.dnd_backend.domain.model.PasswordReset.PasswordResetToken;
import com.dndcrowler.dnd_backend.domain.model.User.User;
import com.dndcrowler.dnd_backend.domain.model.User.UserRole;

@ExtendWith(MockitoExtension.class)
class ConfirmPasswordResetServiceTest {
	@Mock
	UserRepositoryPort userRepository;
	@Mock
	PasswordResetTokenRepositoryPort tokenRepository;
	@Mock
	PasswordCredentialsRepositoryPort credentialsRepository;
	@Mock
	VerificationCodeHasherPort codeHasher;
	@Mock
	PasswordHasherPort passwordHasher;
	@InjectMocks
	ConfirmPasswordResetService service;

	@Test
	void resetsPasswordAndConsumesToken() {
		stubUsableToken();
		when(codeHasher.matches("123456", "code-hash"))
				.thenReturn(true);
		when(credentialsRepository.findByUserIdForUpdate(42L))
				.thenReturn(Optional.of(credentials()));
		when(passwordHasher.matches("new-password", "old-hash"))
				.thenReturn(false);
		when(passwordHasher.hashPassword("new-password"))
				.thenReturn("new-hash");

		assertTrue(service.confirmPasswordReset(command()));

		ArgumentCaptor<PasswordCredentials> credentialsCaptor =
				ArgumentCaptor.forClass(PasswordCredentials.class);
		verify(credentialsRepository).save(credentialsCaptor.capture());
		assertEquals("new-hash", credentialsCaptor.getValue().passwordHash());

		ArgumentCaptor<PasswordResetToken> tokenCaptor =
				ArgumentCaptor.forClass(PasswordResetToken.class);
		verify(tokenRepository).save(tokenCaptor.capture());
		assertTrue(tokenCaptor.getValue().usedAt() != null);
	}

	@Test
	void recordsFailedCodeAttempt() {
		stubUsableToken();
		when(codeHasher.matches("123456", "code-hash"))
				.thenReturn(false);

		assertFalse(service.confirmPasswordReset(command()));

		ArgumentCaptor<PasswordResetToken> captor =
				ArgumentCaptor.forClass(PasswordResetToken.class);
		verify(tokenRepository).save(captor.capture());
		assertEquals(1, captor.getValue().failedAttempts());
		verifyNoInteractions(credentialsRepository, passwordHasher);
	}

	@Test
	void rejectsUnknownEmailWithoutLookingUpToken() {
		when(userRepository.findByEmailForUpdate("alice@example.com"))
				.thenReturn(Optional.empty());

		assertFalse(service.confirmPasswordReset(command()));
		verifyNoInteractions(tokenRepository, credentialsRepository,
				codeHasher, passwordHasher);
	}

	@Test
	void rejectsExpiredToken() {
		when(userRepository.findByEmailForUpdate("alice@example.com"))
				.thenReturn(Optional.of(user()));
		when(tokenRepository.findCurrentByUserId(42L))
				.thenReturn(Optional.of(new PasswordResetToken(
						10L,
						42L,
						"code-hash",
						Instant.now().minusSeconds(600),
						Instant.now().minusSeconds(1),
						null,
						0)));

		assertFalse(service.confirmPasswordReset(command()));
		verify(tokenRepository, never()).save(any());
		verifyNoInteractions(credentialsRepository, codeHasher, passwordHasher);
	}

	@Test
	void rejectsReusedPasswordWithoutConsumingToken() {
		stubUsableToken();
		when(codeHasher.matches("123456", "code-hash"))
				.thenReturn(true);
		when(credentialsRepository.findByUserIdForUpdate(42L))
				.thenReturn(Optional.of(credentials()));
		when(passwordHasher.matches("new-password", "old-hash"))
				.thenReturn(true);

		assertThrows(
				PasswordReuseException.class,
				() -> service.confirmPasswordReset(command()));
		verify(tokenRepository, never()).save(any());
		verify(credentialsRepository, never()).save(any());
	}

	private void stubUsableToken() {
		when(userRepository.findByEmailForUpdate("alice@example.com"))
				.thenReturn(Optional.of(user()));
		when(tokenRepository.findCurrentByUserId(42L))
				.thenReturn(Optional.of(token()));
	}

	private ConfirmPasswordResetCommand command() {
		return new ConfirmPasswordResetCommand(
				"alice@example.com",
				"123456",
				"new-password");
	}

	private PasswordResetToken token() {
		Instant now = Instant.now();
		return new PasswordResetToken(
				10L,
				42L,
				"code-hash",
				now.minusSeconds(10),
				now.plusSeconds(290),
				null,
				0);
	}

	private PasswordCredentials credentials() {
		return new PasswordCredentials(
				42L,
				"old-hash",
				Instant.parse("2026-01-01T10:00:00Z"));
	}

	private User user() {
		Instant now = Instant.parse("2026-01-01T10:00:00Z");
		return new User(
				42L,
				"alice",
				"alice@example.com",
				UserRole.USER,
				now,
				now,
				now);
	}
}
