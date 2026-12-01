package com.dndcrowler.dnd_backend.application.service.User;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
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
import org.springframework.context.ApplicationEventPublisher;

import com.dndcrowler.dnd_backend.application.port.in.command.User.RequestPasswordResetCommand;
import com.dndcrowler.dnd_backend.application.port.out.Email.VerificationCodeHasherPort;
import com.dndcrowler.dnd_backend.application.port.out.Password.PasswordResetTokenRepositoryPort;
import com.dndcrowler.dnd_backend.application.port.out.User.UserRepositoryPort;
import com.dndcrowler.dnd_backend.domain.model.PasswordReset.PasswordResetToken;
import com.dndcrowler.dnd_backend.domain.model.User.User;
import com.dndcrowler.dnd_backend.domain.model.User.UserRole;

@ExtendWith(MockitoExtension.class)
class RequestPasswordResetServiceTest {
	@Mock
	UserRepositoryPort userRepository;
	@Mock
	PasswordResetTokenRepositoryPort tokenRepository;
	@Mock
	VerificationCodeHasherPort codeHasher;
	@Mock
	ApplicationEventPublisher events;
	@InjectMocks
	RequestPasswordResetService service;

	@Test
	void issuesHashedCodeForVerifiedUser() {
		User user = user(Instant.parse("2026-01-01T10:00:00Z"));
		when(userRepository.findByEmailForUpdate(user.email()))
				.thenReturn(Optional.of(user));
		when(codeHasher.hash(any())).thenReturn("code-hash");
		when(tokenRepository.save(any()))
				.thenAnswer(invocation -> {
					PasswordResetToken token = invocation.getArgument(0);
					return new PasswordResetToken(
							10L,
							token.userId(),
							token.tokenHash(),
							token.createdAt(),
							token.expiresAt(),
							token.usedAt(),
							token.failedAttempts());
				});

		service.requestPasswordReset(
				new RequestPasswordResetCommand(user.email()));

		ArgumentCaptor<PasswordResetToken> tokenCaptor =
				ArgumentCaptor.forClass(PasswordResetToken.class);
		verify(tokenRepository).save(tokenCaptor.capture());
		assertEquals(user.id(), tokenCaptor.getValue().userId());
		assertEquals("code-hash", tokenCaptor.getValue().tokenHash());
		assertTrue(tokenCaptor.getValue().expiresAt()
				.isAfter(tokenCaptor.getValue().createdAt()));

		ArgumentCaptor<PasswordResetCodeIssuedEvent> eventCaptor =
				ArgumentCaptor.forClass(PasswordResetCodeIssuedEvent.class);
		verify(events).publishEvent(eventCaptor.capture());
		assertEquals(user.email(), eventCaptor.getValue().email());
		assertTrue(eventCaptor.getValue().code().matches("\\d{6}"));
	}

	@Test
	void silentlyIgnoresUnknownEmail() {
		when(userRepository.findByEmailForUpdate("missing@example.com"))
				.thenReturn(Optional.empty());

		service.requestPasswordReset(
				new RequestPasswordResetCommand("missing@example.com"));

		verifyNoInteractions(tokenRepository, codeHasher, events);
	}

	@Test
	void silentlyIgnoresUnverifiedUser() {
		User user = user(null);
		when(userRepository.findByEmailForUpdate(user.email()))
				.thenReturn(Optional.of(user));

		service.requestPasswordReset(
				new RequestPasswordResetCommand(user.email()));

		verifyNoInteractions(tokenRepository, codeHasher, events);
	}

	private User user(Instant verifiedAt) {
		Instant now = Instant.parse("2026-01-01T09:00:00Z");
		return new User(
				42L,
				"alice",
				"alice@example.com",
				UserRole.USER,
				now,
				now,
				verifiedAt);
	}
}
