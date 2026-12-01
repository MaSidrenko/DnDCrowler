package com.dndcrowler.dnd_backend.application.service.User;

import java.time.Instant;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.dndcrowler.dnd_backend.application.port.in.ConfirmPasswordResetUseCase;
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

@Service
public class ConfirmPasswordResetService
		implements ConfirmPasswordResetUseCase {
	private static final Logger log =
			LoggerFactory.getLogger(ConfirmPasswordResetService.class);

	private final UserRepositoryPort userRepository;
	private final PasswordResetTokenRepositoryPort tokenRepository;
	private final PasswordCredentialsRepositoryPort credentialsRepository;
	private final VerificationCodeHasherPort codeHasher;
	private final PasswordHasherPort passwordHasher;

	public ConfirmPasswordResetService(
			UserRepositoryPort userRepository,
			PasswordResetTokenRepositoryPort tokenRepository,
			PasswordCredentialsRepositoryPort credentialsRepository,
			VerificationCodeHasherPort codeHasher,
			PasswordHasherPort passwordHasher) {
		this.userRepository = userRepository;
		this.tokenRepository = tokenRepository;
		this.credentialsRepository = credentialsRepository;
		this.codeHasher = codeHasher;
		this.passwordHasher = passwordHasher;
	}

	@Override
	@Transactional
	public boolean confirmPasswordReset(
			ConfirmPasswordResetCommand command) {
		User user = userRepository.findByEmailForUpdate(command.email())
				.orElse(null);
		if (user == null) {
			return false;
		}

		PasswordResetToken token = tokenRepository
				.findCurrentByUserId(user.id())
				.orElse(null);
		Instant now = Instant.now();
		if (token == null || !token.canBeUsedAt(now)) {
			return false;
		}

		if (!codeHasher.matches(command.code(), token.tokenHash())) {
			tokenRepository.save(token.registerFailedAttempt());
			log.debug(
					"Password reset rejected: code mismatch, tokenId={}",
					token.id());
			return false;
		}

		PasswordCredentials credentials = credentialsRepository
				.findByUserIdForUpdate(user.id())
				.orElse(null);
		if (credentials == null) {
			log.warn(
					"Password reset rejected: credentials missing, userId={}",
					user.id());
			return false;
		}
		if (passwordHasher.matches(
				command.newPassword(),
				credentials.passwordHash())) {
			throw new PasswordReuseException();
		}

		String newHash = passwordHasher.hashPassword(command.newPassword());
		credentialsRepository.save(credentials.changePassword(newHash));
		tokenRepository.save(token.markAsUsed(now));
		log.info("Password reset completed: userId={}", user.id());
		return true;
	}
}
