package com.dndcrowler.dnd_backend.application.service.exception;

public class ProtectedAdminAccountException extends RuntimeException {
	public ProtectedAdminAccountException() {
		super("Administrator accounts cannot be blocked");
	}
}
