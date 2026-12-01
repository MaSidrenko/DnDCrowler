package com.dndcrowler.dnd_backend.application.service.User;

import java.security.SecureRandom;
import java.time.Duration;
import java.time.Instant;
import java.util.Locale;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.dndcrowler.dnd_backend.application.port.in.RequestPasswordResetUseCase;
import com.dndcrowler.dnd_backend.application.port.in.command.User.RequestPasswordResetCommand;
import com.dndcrowler.dnd_backend.application.port.out.Email.VerificationCodeHasherPort;
import com.dndcrowler.dnd_backend.application.port.out.Password.PasswordResetTokenRepositoryPort;
import com.dndcrowler.dnd_backend.application.port.out.User.UserRepositoryPort;
import com.dndcrowler.dnd_backend.domain.model.PasswordReset.PasswordResetToken;
import com.dndcrowler.dnd_backend.domain.model.User.User;

@Service
public class RequestPasswordResetService
		implements RequestPasswordResetUseCase {
	private static final Logger log =
			LoggerFactory.getLogger(RequestPasswordResetService.class);
	private static final SecureRandom RANDOM = new SecureRandom();
	private static final Duration TOKEN_LIFETIME = Duration.ofMinutes(5);

	private final UserRepositoryPort userRepository;
	private final PasswordResetTokenRepositoryPort tokenRepository;
	private final VerificationCodeHasherPort codeHasher;
	private final ApplicationEventPublisher events;

	public RequestPasswordResetService(
			UserRepositoryPort userRepository,
			PasswordResetTokenRepositoryPort tokenRepository,
			VerificationCodeHasherPort codeHasher,
			ApplicationEventPublisher events) {
		this.userRepository = userRepository;
		this.tokenRepository = tokenRepository;
		this.codeHasher = codeHasher;
		this.events = events;
	}

	@Override
	@Transactional
	public void requestPasswordReset(RequestPasswordResetCommand command) {
		User user = userRepository.findByEmailForUpdate(command.email())
				.orElse(null);

		if (user == null || user.emailVerifiedAt() == null) {
			log.debug("Password reset request ignored for unavailable account");
			return;
		}

		String code = String.format(
				Locale.ROOT,
				"%06d",
				RANDOM.nextInt(1_000_000));
		Instant now = Instant.now();
		PasswordResetToken token = PasswordResetToken.create(
				user.id(),
				codeHasher.hash(code),
				now,
				now.plus(TOKEN_LIFETIME));
		PasswordResetToken saved = tokenRepository.save(token);

		events.publishEvent(
				new PasswordResetCodeIssuedEvent(user.email(), code));
		log.info(
				"Password reset token issued: userId={}, tokenId={}",
				user.id(),
				saved.id());
	}
}
