package com.dndcrowler.dnd_backend.application.service.Admin;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.dndcrowler.dnd_backend.application.port.in.AdminBootstrapUseCase;
import com.dndcrowler.dnd_backend.application.port.out.User.UserRepositoryPort;
import com.dndcrowler.dnd_backend.application.service.exception.AdminBootstrapException;
import com.dndcrowler.dnd_backend.domain.model.User.User;
import com.dndcrowler.dnd_backend.domain.model.User.UserRole;
import com.dndcrowler.dnd_backend.domain.model.User.UserStatus;

@Service
public class AdminBootstrapService implements AdminBootstrapUseCase {
	private static final Logger log =
			LoggerFactory.getLogger(AdminBootstrapService.class);

	private final UserRepositoryPort userRepository;

	public AdminBootstrapService(UserRepositoryPort userRepository) {
		this.userRepository = userRepository;
	}

	@Override
	@Transactional
	public void ensureAdministrator(String email) {
		User user = userRepository.findByEmail(email)
				.orElseThrow(() -> new AdminBootstrapException(
						"Configured administrator account does not exist"));

		if (user.accountStatus() != UserStatus.ACTIVE) {
			throw new AdminBootstrapException(
					"Configured administrator account is blocked");
		}
		if (user.emailVerifiedAt() == null) {
			throw new AdminBootstrapException(
					"Configured administrator email is not verified");
		}
		if (user.role() == UserRole.ADMIN) {
			return;
		}

		User saved = userRepository.save(user.promoteToAdmin());
		log.info("Initial administrator configured: userId={}", saved.id());
	}
}
