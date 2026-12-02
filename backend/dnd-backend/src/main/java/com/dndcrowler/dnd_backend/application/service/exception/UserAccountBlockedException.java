package com.dndcrowler.dnd_backend.application.service.exception;

public class UserAccountBlockedException extends RuntimeException {
	public UserAccountBlockedException() {
		super("User account is blocked");
	}
}
