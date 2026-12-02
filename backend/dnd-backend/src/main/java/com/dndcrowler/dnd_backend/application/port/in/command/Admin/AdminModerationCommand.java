package com.dndcrowler.dnd_backend.application.port.in.command.Admin;

public record AdminModerationCommand(
		Long currentAdminId,
		String reason) {
	public AdminModerationCommand {
		if (currentAdminId == null || currentAdminId <= 0) {
			throw new IllegalArgumentException(
					"Administrator ID must be positive");
		}
		if (reason == null || reason.isBlank() || reason.length() > 1000) {
			throw new IllegalArgumentException(
					"Moderation reason must contain 1 to 1000 characters");
		}
		reason = reason.trim();
	}
}
