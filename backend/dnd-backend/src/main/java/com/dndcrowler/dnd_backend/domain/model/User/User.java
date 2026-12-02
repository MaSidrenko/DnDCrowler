package com.dndcrowler.dnd_backend.domain.model.User;

import java.time.Instant;
import java.util.regex.Pattern;

import com.dndcrowler.dnd_backend.domain.exception.user.InvalidUserCreatedAtException;
import com.dndcrowler.dnd_backend.domain.exception.user.InvalidUserEmailException;
import com.dndcrowler.dnd_backend.domain.exception.user.InvalidUserEmailPatternException;
import com.dndcrowler.dnd_backend.domain.exception.user.InvalidUserRoleException;
import com.dndcrowler.dnd_backend.domain.exception.user.InvalidUserUpdatedAtBeforeCreatedAtException;
import com.dndcrowler.dnd_backend.domain.exception.user.InvalidUserUpdatedAtException;
import com.dndcrowler.dnd_backend.domain.exception.user.InvalidUserUsernameException;
import com.dndcrowler.dnd_backend.domain.exception.user.InvalidUserUsernameLengthException;
import com.dndcrowler.dnd_backend.domain.exception.user.InvalidUserModerationStateException;

public record User(
		Long id,
		String username,
		String email,
		UserRole role,
		String avatarKey,
		UserStatus accountStatus,
		String moderationReason,
		Instant blockedAt,
		Instant createdAt,
		Instant updatedAt,
		Instant emailVerifiedAt) {
	public User(
			Long id,
			String username,
			String email,
			UserRole role,
			String avatarKey,
			Instant createdAt,
			Instant updatedAt,
			Instant emailVerifiedAt) {
		this(
				id,
				username,
				email,
				role,
				avatarKey,
				UserStatus.ACTIVE,
				null,
				null,
				createdAt,
				updatedAt,
				emailVerifiedAt);
	}

	private static final Pattern EMAIL_PATTERN = Pattern.compile("^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$");

	public User(
			Long id,
			String username,
			String email,
			UserRole role,
			Instant createdAt,
			Instant updatedAt,
			Instant emailVerifiedAt) {
		this(
				id,
				username,
				email,
				role,
				null,
				UserStatus.ACTIVE,
				null,
				null,
				createdAt,
				updatedAt,
				emailVerifiedAt);
	}

	public User {

		if (username == null || username.isBlank())
			throw new InvalidUserUsernameException();

		if (username.length() > 255)
			throw new InvalidUserUsernameLengthException();

		if (role == null)
			throw new InvalidUserRoleException();

		if (accountStatus == null) {
			throw new InvalidUserModerationStateException(
					"User account status is required");
		}

		if (accountStatus == UserStatus.BLOCKED
				&& (moderationReason == null
						|| moderationReason.isBlank()
						|| blockedAt == null)) {
			throw new InvalidUserModerationStateException(
					"Blocked user requires a reason and blocked time");
		}

		if (accountStatus == UserStatus.ACTIVE
				&& (moderationReason != null || blockedAt != null)) {
			throw new InvalidUserModerationStateException(
					"Active user cannot have blocking details");
		}

		if (email == null || email.isBlank())
			throw new InvalidUserEmailException();

		if (createdAt == null)
			throw new InvalidUserCreatedAtException();

		if (updatedAt == null)
			throw new InvalidUserUpdatedAtException();

		if (!EMAIL_PATTERN.matcher(email).matches())
			throw new InvalidUserEmailPatternException();

		if (updatedAt.isBefore(createdAt))
			throw new InvalidUserUpdatedAtBeforeCreatedAtException();

	}

	public static User create(String username, String email) {
		Instant now = Instant.now();
		return new User(
				null,
				username,
				email,
				UserRole.USER,
				null,
				UserStatus.ACTIVE,
				null,
				null,
				now,
				now,
				null);
	}

	public User emailVerifyAt() {
		Instant now = Instant.now();
		return copy(
				username,
				avatarKey,
				accountStatus,
				moderationReason,
				blockedAt,
				now,
				now);
	}

	public User changeUsername(String newUsername) {
		return copy(
				newUsername,
				avatarKey,
				accountStatus,
				moderationReason,
				blockedAt,
				Instant.now(),
				emailVerifiedAt);
	}

	public User changeAvatar(String newAvatarKey) {
		return copy(
				username,
				newAvatarKey,
				accountStatus,
				moderationReason,
				blockedAt,
				Instant.now(),
				emailVerifiedAt);
	}

	public User block(String reason) {
		if (accountStatus == UserStatus.BLOCKED) {
			throw new InvalidUserModerationStateException(
					"User is already blocked");
		}
		if (reason == null || reason.isBlank()) {
			throw new InvalidUserModerationStateException(
					"Blocking reason is required");
		}

		Instant now = Instant.now();
		return copy(
				username,
				avatarKey,
				UserStatus.BLOCKED,
				reason.trim(),
				now,
				now,
				emailVerifiedAt);
	}

	public User unblock() {
		if (accountStatus != UserStatus.BLOCKED) {
			throw new InvalidUserModerationStateException(
					"User is not blocked");
		}

		return copy(
				username,
				avatarKey,
				UserStatus.ACTIVE,
				null,
				null,
				Instant.now(),
				emailVerifiedAt);
	}

	public User promoteToAdmin() {
		if (role == UserRole.ADMIN) {
			return this;
		}

		return new User(
				id,
				username,
				email,
				UserRole.ADMIN,
				avatarKey,
				accountStatus,
				moderationReason,
				blockedAt,
				createdAt,
				Instant.now(),
				emailVerifiedAt);
	}

	private User copy(
			String newUsername,
			String newAvatarKey,
			UserStatus newStatus,
			String newModerationReason,
			Instant newBlockedAt,
			Instant newUpdatedAt,
			Instant newEmailVerifiedAt) {
		return new User(
				id,
				newUsername,
				email,
				role,
				newAvatarKey,
				newStatus,
				newModerationReason,
				newBlockedAt,
				createdAt,
				newUpdatedAt,
				newEmailVerifiedAt);
	}
}
