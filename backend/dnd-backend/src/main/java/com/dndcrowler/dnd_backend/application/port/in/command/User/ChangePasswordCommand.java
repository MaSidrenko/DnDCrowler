package com.dndcrowler.dnd_backend.application.port.in.command.User;

import com.dndcrowler.dnd_backend.application.exception.InvalidNewPasswordException;
import com.dndcrowler.dnd_backend.application.service.exception.InvalidCurrentPasswordException;

public record ChangePasswordCommand(
		Long currentUserId,
		String currentPassword,
		String newPassword) {
	public ChangePasswordCommand {
		if (currentUserId == null || currentUserId <= 0) {
			throw new IllegalArgumentException(
					"Current user ID must be positive");
		}
		if (currentPassword == null || currentPassword.isBlank()) {
			throw new InvalidCurrentPasswordException();
		}
		if (newPassword == null
				|| newPassword.length() < 8
				|| newPassword.length() > 72) {
			throw new InvalidNewPasswordException();
		}
	}

	@Override
	public String toString() {
		return "ChangePasswordCommand[currentUserId=" + currentUserId
				+ ", currentPassword=[REDACTED]"
				+ ", newPassword=[REDACTED]]";
	}
}
