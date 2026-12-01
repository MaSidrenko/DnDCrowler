package com.dndcrowler.dnd_backend.application.service.exception;

public class InvalidCurrentPasswordException extends RuntimeException {
	public InvalidCurrentPasswordException() {
		super("Current password is incorrect");
	}
}
