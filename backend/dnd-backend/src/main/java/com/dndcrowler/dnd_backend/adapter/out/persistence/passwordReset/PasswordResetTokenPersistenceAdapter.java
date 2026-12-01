package com.dndcrowler.dnd_backend.adapter.out.persistence.passwordReset;

import java.util.Optional;

import org.springframework.stereotype.Repository;

import com.dndcrowler.dnd_backend.application.port.out.Password.PasswordResetTokenRepositoryPort;
import com.dndcrowler.dnd_backend.domain.model.PasswordReset.PasswordResetToken;

@Repository
public class PasswordResetTokenPersistenceAdapter
		implements PasswordResetTokenRepositoryPort {
	private final SpringDataPasswordResetTokenRepository repository;

	public PasswordResetTokenPersistenceAdapter(
			SpringDataPasswordResetTokenRepository repository) {
		this.repository = repository;
	}

	@Override
	public PasswordResetToken save(PasswordResetToken token) {
		return repository.save(new PasswordResetTokenJpaEntity(token))
				.toDomain();
	}

	@Override
	public Optional<PasswordResetToken> findCurrentByUserId(Long userId) {
		return repository.findFirstByUserIdOrderByIdDesc(userId)
				.map(PasswordResetTokenJpaEntity::toDomain);
	}
}
