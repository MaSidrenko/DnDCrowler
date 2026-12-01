package com.dndcrowler.dnd_backend.domain.exception.passwordReset;

public class InvalidPasswordResetTokenException
		extends IllegalArgumentException {
	public InvalidPasswordResetTokenException(String message) {
		super(message);
	}
}
