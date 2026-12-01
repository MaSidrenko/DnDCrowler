package com.dndcrowler.dnd_backend.adapter.out.persistence.passwordReset;

import java.time.Instant;

import com.dndcrowler.dnd_backend.domain.model.PasswordReset.PasswordResetToken;

import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "password_reset_tokens")
public class PasswordResetTokenJpaEntity {
	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	private Long id;
	private Long userId;
	private String tokenHash;
	private Instant createdAt;
	private Instant expiresAt;
	private Instant usedAt;
	private int failedAttempts;

	protected PasswordResetTokenJpaEntity() {
	}

	public PasswordResetTokenJpaEntity(PasswordResetToken token) {
		this.id = token.id();
		this.userId = token.userId();
		this.tokenHash = token.tokenHash();
		this.createdAt = token.createdAt();
		this.expiresAt = token.expiresAt();
		this.usedAt = token.usedAt();
		this.failedAttempts = token.failedAttempts();
	}

	public PasswordResetToken toDomain() {
		return new PasswordResetToken(
				id,
				userId,
				tokenHash,
				createdAt,
				expiresAt,
				usedAt,
				failedAttempts);
	}
}
