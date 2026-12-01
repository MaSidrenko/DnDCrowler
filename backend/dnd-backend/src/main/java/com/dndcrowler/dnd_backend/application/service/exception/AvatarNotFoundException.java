package com.dndcrowler.dnd_backend.application.service.exception;

public class AvatarNotFoundException extends RuntimeException {

	public AvatarNotFoundException() {
		super("User avatar was not found");
	}
}
