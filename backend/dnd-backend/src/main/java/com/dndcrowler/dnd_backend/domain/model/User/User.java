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

public record User(
		Long id,
		String username,
		String email,
		UserRole role,
		String avatarKey,
		Instant createdAt,
		Instant updatedAt,
		Instant emailVerifiedAt) {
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
		return new User(null, username, email, UserRole.USER, null, now, now, null);
	}

	public User emailVerifyAt() {
		Instant now = Instant.now();
		return new User(id, username, email, role, avatarKey, createdAt, now, now);
	}

	public User changeUsername(String newUsername) {
		return new User(id, newUsername, email, role, avatarKey, createdAt, Instant.now(), emailVerifiedAt);
	}

	public User changeAvatar(String newAvatarKey) {
		return new User(id, username, email, role, newAvatarKey, createdAt, Instant.now(), emailVerifiedAt);
	}
}
