package com.dndcrowler.dnd_backend.application.service.exception;

public class InvalidAvatarException extends IllegalArgumentException {

	public InvalidAvatarException(String message) {
		super(message);
	}
}
