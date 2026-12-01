package com.dndcrowler.dnd_backend.domain.model.Moderation;

import java.time.Instant;

public record ModerationAction(
		Long id,
		Long adminId,
		ModerationTargetType targetType,
		Long targetId,
		ModerationActionType actionType,
		String reason,
		Instant createdAt) {
	public ModerationAction {
		if (adminId == null || adminId <= 0) {
			throw new IllegalArgumentException(
					"Administrator ID must be positive");
		}
		if (targetType == null || actionType == null) {
			throw new IllegalArgumentException(
					"Moderation target and action are required");
		}
		if (targetId == null || targetId <= 0) {
			throw new IllegalArgumentException(
					"Moderation target ID must be positive");
		}
		if (reason == null || reason.isBlank() || reason.length() > 1000) {
			throw new IllegalArgumentException(
					"Moderation reason must contain 1 to 1000 characters");
		}
		if (createdAt == null) {
			throw new IllegalArgumentException(
					"Moderation action creation time is required");
		}
	}

	public static ModerationAction create(
			Long adminId,
			ModerationTargetType targetType,
			Long targetId,
			ModerationActionType actionType,
			String reason) {
		return new ModerationAction(
				null,
				adminId,
				targetType,
				targetId,
				actionType,
				reason.trim(),
				Instant.now());
	}
}
