package com.dndcrowler.dnd_backend.application.port.out.Admin;

import java.util.Optional;

import com.dndcrowler.dnd_backend.application.model.PageResult;
import com.dndcrowler.dnd_backend.application.port.in.query.AdminUserSearchCriteria;
import com.dndcrowler.dnd_backend.domain.model.User.User;
import com.dndcrowler.dnd_backend.domain.model.User.UserStatus;

public interface AdminUserRepositoryPort {
	Optional<User> findByIdForUpdate(Long userId);

	PageResult<User> searchUsers(AdminUserSearchCriteria criteria);

	long countUsers();

	long countUsersByStatus(UserStatus status);
}
