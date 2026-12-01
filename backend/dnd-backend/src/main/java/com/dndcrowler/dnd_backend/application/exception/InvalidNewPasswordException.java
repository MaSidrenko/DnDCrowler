package com.dndcrowler.dnd_backend.application.exception;

public class InvalidNewPasswordException extends IllegalArgumentException {
	public InvalidNewPasswordException() {
		super("New password must contain between 8 and 72 characters");
	}
}
