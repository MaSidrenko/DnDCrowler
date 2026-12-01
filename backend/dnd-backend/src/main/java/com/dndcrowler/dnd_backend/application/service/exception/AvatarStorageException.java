package com.dndcrowler.dnd_backend.application.service.exception;

public class AvatarStorageException extends RuntimeException {

	public AvatarStorageException(String message, Throwable cause) {
		super(message, cause);
	}

	public AvatarStorageException(String message) {
		super(message);
	}
}
