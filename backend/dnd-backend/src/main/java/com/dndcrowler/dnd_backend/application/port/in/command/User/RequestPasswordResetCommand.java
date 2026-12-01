package com.dndcrowler.dnd_backend.application.port.in.command.User;

import java.util.regex.Pattern;

import com.dndcrowler.dnd_backend.application.exception.InvalidPasswordResetRequestException;

public record RequestPasswordResetCommand(String email) {
	private static final Pattern EMAIL_PATTERN =
			Pattern.compile("^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$");

	public RequestPasswordResetCommand {
		if (email == null || email.isBlank()
				|| !EMAIL_PATTERN.matcher(email).matches()) {
			throw new InvalidPasswordResetRequestException(
					"A valid email is required");
		}
	}
}
