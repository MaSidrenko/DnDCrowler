package com.dndcrowler.dnd_backend.adapter.out.persistence.passwordReset;

import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;

import jakarta.persistence.LockModeType;

public interface SpringDataPasswordResetTokenRepository
		extends JpaRepository<PasswordResetTokenJpaEntity, Long> {
	@Lock(LockModeType.PESSIMISTIC_WRITE)
	Optional<PasswordResetTokenJpaEntity>
			findFirstByUserIdOrderByIdDesc(Long userId);
}
