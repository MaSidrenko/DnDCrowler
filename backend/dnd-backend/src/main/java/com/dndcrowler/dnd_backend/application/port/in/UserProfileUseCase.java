package com.dndcrowler.dnd_backend.application.port.in;

import com.dndcrowler.dnd_backend.application.port.in.command.User.UpdateProfileCommand;
import com.dndcrowler.dnd_backend.domain.model.User.User;

public interface UserProfileUseCase {
	User getMyProfile(Long currentUserId);

	User updateMyProfile(UpdateProfileCommand command);
}
