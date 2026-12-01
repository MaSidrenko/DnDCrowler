package com.dndcrowler.dnd_backend.application.port.in.command.User;

import com.dndcrowler.dnd_backend.domain.exception.user.InvalidUserUsernameException;
import com.dndcrowler.dnd_backend.domain.exception.user.InvalidUserUsernameLengthException;

public record UpdateProfileCommand(
		Long currentUserId,
		String username) {
	public UpdateProfileCommand {
		if (currentUserId == null || currentUserId <= 0) {
			throw new IllegalArgumentException(
					"Current user ID must be positive");
		}

		if (username == null || username.isBlank()) {
			throw new InvalidUserUsernameException();
		}
		if (username.length() > 255) {
			throw new InvalidUserUsernameLengthException();
		}
	}
}
