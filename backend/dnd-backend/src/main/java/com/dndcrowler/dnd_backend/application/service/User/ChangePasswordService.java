package com.dndcrowler.dnd_backend.application.service.User;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.dndcrowler.dnd_backend.application.port.in.ChangePasswordUseCase;
import com.dndcrowler.dnd_backend.application.port.in.command.User.ChangePasswordCommand;
import com.dndcrowler.dnd_backend.application.port.out.Password.PasswordCredentialsRepositoryPort;
import com.dndcrowler.dnd_backend.application.port.out.Password.PasswordHasherPort;
import com.dndcrowler.dnd_backend.application.service.exception.InvalidCurrentPasswordException;
import com.dndcrowler.dnd_backend.application.service.exception.PasswordReuseException;
import com.dndcrowler.dnd_backend.domain.model.Password.PasswordCredentials;

@Service
public class ChangePasswordService implements ChangePasswordUseCase {
	private static final Logger log =
			LoggerFactory.getLogger(ChangePasswordService.class);

	private final PasswordCredentialsRepositoryPort credentialsRepository;
	private final PasswordHasherPort passwordHasher;

	public ChangePasswordService(
			PasswordCredentialsRepositoryPort credentialsRepository,
			PasswordHasherPort passwordHasher) {
		this.credentialsRepository = credentialsRepository;
		this.passwordHasher = passwordHasher;
	}

	@Override
	@Transactional
	public void changePassword(ChangePasswordCommand command) {
		PasswordCredentials credentials = credentialsRepository
				.findByUserIdForUpdate(command.currentUserId())
				.orElseThrow(InvalidCurrentPasswordException::new);

		if (!passwordHasher.matches(
				command.currentPassword(),
				credentials.passwordHash())) {
			throw new InvalidCurrentPasswordException();
		}
		if (passwordHasher.matches(
				command.newPassword(),
				credentials.passwordHash())) {
			throw new PasswordReuseException();
		}

		String newHash = passwordHasher.hashPassword(command.newPassword());
		credentialsRepository.save(credentials.changePassword(newHash));
		log.info("Password changed: userId={}", command.currentUserId());
	}
}
