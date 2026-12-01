package com.dndcrowler.dnd_backend.application.port.in.command.User;

import com.dndcrowler.dnd_backend.application.exception.InvalidNewPasswordException;
import com.dndcrowler.dnd_backend.application.exception.InvalidPasswordResetRequestException;

public record ConfirmPasswordResetCommand(
		String email,
		String code,
		String newPassword) {
	public ConfirmPasswordResetCommand {
		new RequestPasswordResetCommand(email);
		if (code == null || !code.matches("\\d{6}")) {
			throw new InvalidPasswordResetRequestException(
					"Password reset code must contain six digits");
		}
		if (newPassword == null
				|| newPassword.length() < 8
				|| newPassword.length() > 72) {
			throw new InvalidNewPasswordException();
		}
	}

	@Override
	public String toString() {
		return "ConfirmPasswordResetCommand[email=" + email
				+ ", code=[REDACTED]"
				+ ", newPassword=[REDACTED]]";
	}
}
