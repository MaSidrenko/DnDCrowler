package com.dndcrowler.dnd_backend.adapter.in.web.profile.DTO.Response;

import java.time.Instant;

import com.dndcrowler.dnd_backend.domain.model.User.User;
import com.dndcrowler.dnd_backend.domain.model.User.UserRole;

public record UserProfileResponse(
		Long userId,
		String username,
		String email,
		UserRole role,
		String avatarUrl,
		Instant createdAt,
		Instant updatedAt,
		boolean emailVerified) {

	private static final String AVATAR_URL = "/api/users/me/avatar";

	public static UserProfileResponse from(User user) {
		return new UserProfileResponse(
				user.id(),
				user.username(),
				user.email(),
				user.role(),
				user.avatarKey() == null ? null : AVATAR_URL,
				user.createdAt(),
				user.updatedAt(),
				user.emailVerifiedAt() != null);
	}
}
