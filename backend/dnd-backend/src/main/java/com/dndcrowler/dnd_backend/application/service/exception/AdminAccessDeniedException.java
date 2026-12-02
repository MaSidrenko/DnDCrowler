package com.dndcrowler.dnd_backend.application.service.exception;

public class AdminAccessDeniedException extends RuntimeException {
	public AdminAccessDeniedException() {
		super("Administrator access is required");
	}
}
