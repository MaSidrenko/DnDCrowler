package com.dndcrowler.dnd_backend.application.port.in.query;

import com.dndcrowler.dnd_backend.domain.model.Moderation.ModerationActionType;
import com.dndcrowler.dnd_backend.domain.model.Moderation.ModerationTargetType;

public record ModerationActionSearchCriteria(
		Long adminId,
		ModerationTargetType targetType,
		ModerationActionType actionType,
		Long targetId,
		int page,
		int size) {
	public ModerationActionSearchCriteria(
			ModerationTargetType targetType,
			ModerationActionType actionType,
			Long targetId,
			int page,
			int size) {
		this(null, targetType, actionType, targetId, page, size);
	}

	public ModerationActionSearchCriteria {
		if (adminId != null && adminId <= 0) {
			throw new IllegalArgumentException(
					"Administrator ID must be positive");
		}
		if (targetId != null && targetId <= 0) {
			throw new IllegalArgumentException(
					"Moderation target ID must be positive");
		}
		if (page < 0 || size < 1 || size > 100) {
			throw new IllegalArgumentException(
					"Page must be non-negative and size must be between 1 and 100");
		}
	}
}
