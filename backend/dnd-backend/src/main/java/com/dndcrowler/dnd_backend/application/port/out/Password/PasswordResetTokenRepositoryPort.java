package com.dndcrowler.dnd_backend.application.port.out.Password;

import java.util.Optional;

import com.dndcrowler.dnd_backend.domain.model.PasswordReset.PasswordResetToken;

public interface PasswordResetTokenRepositoryPort {
	PasswordResetToken save(PasswordResetToken token);

	Optional<PasswordResetToken> findCurrentByUserId(Long userId);
}
