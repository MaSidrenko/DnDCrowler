package com.dndcrowler.dnd_backend.application.exception;

public class InvalidPasswordResetRequestException
		extends IllegalArgumentException {
	public InvalidPasswordResetRequestException(String message) {
		super(message);
	}
}
