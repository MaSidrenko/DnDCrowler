package com.dndcrowler.dnd_backend.adapter.in.web.admin.dto;

import java.time.Instant;

import com.dndcrowler.dnd_backend.domain.model.Moderation.ModerationAction;
import com.dndcrowler.dnd_backend.domain.model.Moderation.ModerationActionType;
import com.dndcrowler.dnd_backend.domain.model.Moderation.ModerationTargetType;

public record ModerationActionResponse(
		Long id,
		Long adminId,
		ModerationTargetType targetType,
		Long targetId,
		ModerationActionType actionType,
		String reason,
		Instant createdAt) {
	public static ModerationActionResponse from(ModerationAction action) {
		return new ModerationActionResponse(
				action.id(),
				action.adminId(),
				action.targetType(),
				action.targetId(),
				action.actionType(),
				action.reason(),
				action.createdAt());
	}
}
