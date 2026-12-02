package com.dndcrowler.dnd_backend.adapter.in.web.admin.dto;

import java.time.Instant;

import com.dndcrowler.dnd_backend.domain.model.User.User;
import com.dndcrowler.dnd_backend.domain.model.User.UserRole;
import com.dndcrowler.dnd_backend.domain.model.User.UserStatus;

public record AdminUserResponse(
		Long id,
		String username,
		String email,
		UserRole role,
		String avatarKey,
		UserStatus accountStatus,
		String moderationReason,
		Instant blockedAt,
		Instant createdAt,
		Instant updatedAt,
		Instant emailVerifiedAt) {
	public static AdminUserResponse from(User user) {
		return new AdminUserResponse(
				user.id(),
				user.username(),
				user.email(),
				user.role(),
				user.avatarKey(),
				user.accountStatus(),
				user.moderationReason(),
				user.blockedAt(),
				user.createdAt(),
				user.updatedAt(),
				user.emailVerifiedAt());
	}
}
