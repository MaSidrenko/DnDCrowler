package com.dndcrowler.dnd_backend.application.service.exception;

public class InvalidPasswordResetCodeException extends RuntimeException {
	public InvalidPasswordResetCodeException() {
		super("Password reset code is invalid or expired");
	}
}
