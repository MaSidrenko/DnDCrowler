package com.dndcrowler.dnd_backend.application.service.exception;

public class PasswordReuseException extends RuntimeException {
	public PasswordReuseException() {
		super("New password must differ from the current password");
	}
}
