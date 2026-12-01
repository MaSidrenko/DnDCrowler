package com.dndcrowler.dnd_backend.application.port.in.query;

import com.dndcrowler.dnd_backend.domain.model.User.UserRole;
import com.dndcrowler.dnd_backend.domain.model.User.UserStatus;

public record AdminUserSearchCriteria(
		String query,
		UserStatus status,
		UserRole role,
		int page,
		int size) {
	public AdminUserSearchCriteria {
		query = query == null || query.isBlank() ? null : query.trim();
		validatePage(page, size);
	}

	private static void validatePage(int page, int size) {
		if (page < 0 || size < 1 || size > 100) {
			throw new IllegalArgumentException(
					"Page must be non-negative and size must be between 1 and 100");
		}
	}
}
