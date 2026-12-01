package com.dndcrowler.dnd_backend.domain.model.PasswordReset;

import java.time.Instant;

import com.dndcrowler.dnd_backend.domain.exception.passwordReset.InvalidPasswordResetTokenException;

public record PasswordResetToken(
		Long id,
		Long userId,
		String tokenHash,
		Instant createdAt,
		Instant expiresAt,
		Instant usedAt,
		int failedAttempts) {
	public static final int MAX_FAILED_ATTEMPTS = 5;

	public PasswordResetToken {
		if (userId == null || userId <= 0) {
			throw new InvalidPasswordResetTokenException(
					"Password reset token user ID must be positive");
		}
		if (tokenHash == null || tokenHash.isBlank()) {
			throw new InvalidPasswordResetTokenException(
					"Password reset token hash is required");
		}
		if (createdAt == null || expiresAt == null
				|| !expiresAt.isAfter(createdAt)) {
			throw new InvalidPasswordResetTokenException(
					"Password reset token expiration must be after creation");
		}
		if (usedAt != null && usedAt.isBefore(createdAt)) {
			throw new InvalidPasswordResetTokenException(
					"Password reset token usage cannot precede creation");
		}
		if (failedAttempts < 0
				|| failedAttempts > MAX_FAILED_ATTEMPTS) {
			throw new InvalidPasswordResetTokenException(
					"Password reset token failed attempts are invalid");
		}
	}

	public static PasswordResetToken create(
			Long userId,
			String tokenHash,
			Instant now,
			Instant expiresAt) {
		return new PasswordResetToken(
				null,
				userId,
				tokenHash,
				now,
				expiresAt,
				null,
				0);
	}

	public boolean canBeUsedAt(Instant now) {
		return usedAt == null
				&& expiresAt.isAfter(now)
				&& failedAttempts < MAX_FAILED_ATTEMPTS;
	}

	public PasswordResetToken registerFailedAttempt() {
		return new PasswordResetToken(
				id,
				userId,
				tokenHash,
				createdAt,
				expiresAt,
				usedAt,
				Math.min(failedAttempts + 1, MAX_FAILED_ATTEMPTS));
	}

	public PasswordResetToken markAsUsed(Instant now) {
		if (!canBeUsedAt(now)) {
			throw new InvalidPasswordResetTokenException(
					"Password reset token cannot be used");
		}
		return new PasswordResetToken(
				id,
				userId,
				tokenHash,
				createdAt,
				expiresAt,
				now,
				failedAttempts);
	}

	@Override
	public String toString() {
		return "PasswordResetToken[id=" + id
				+ ", userId=" + userId
				+ ", tokenHash=[REDACTED]"
				+ ", createdAt=" + createdAt
				+ ", expiresAt=" + expiresAt
				+ ", usedAt=" + usedAt
				+ ", failedAttempts=" + failedAttempts
				+ "]";
	}
}
