package com.dndcrowler.dnd_backend.application.service.User;

public record PasswordResetCodeIssuedEvent(String email, String code) {
	@Override
	public String toString() {
		return "PasswordResetCodeIssuedEvent[email=[REDACTED], code=[REDACTED]]";
	}
}
