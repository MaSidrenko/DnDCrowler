package com.dndcrowler.dnd_backend.application.service.exception;

public class AdminSelfModerationException extends RuntimeException {
	public AdminSelfModerationException() {
		super("Administrator cannot moderate their own account");
	}
}
