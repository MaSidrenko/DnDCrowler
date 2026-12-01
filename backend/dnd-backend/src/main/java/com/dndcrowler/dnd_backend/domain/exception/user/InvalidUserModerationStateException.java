package com.dndcrowler.dnd_backend.domain.exception.user;

public class InvalidUserModerationStateException
		extends IllegalArgumentException {
	public InvalidUserModerationStateException(String message) {
		super(message);
	}
}
