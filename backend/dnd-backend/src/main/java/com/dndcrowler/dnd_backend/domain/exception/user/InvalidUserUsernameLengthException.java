package com.dndcrowler.dnd_backend.domain.exception.user;

public class InvalidUserUsernameLengthException
		extends IllegalArgumentException {

	public InvalidUserUsernameLengthException() {
		super("Username must not exceed 255 characters");
	}
}
