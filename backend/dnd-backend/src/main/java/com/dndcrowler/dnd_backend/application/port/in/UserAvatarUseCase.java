package com.dndcrowler.dnd_backend.application.port.in;

import com.dndcrowler.dnd_backend.application.model.AvatarContent;
import com.dndcrowler.dnd_backend.application.port.in.command.User.UpdateAvatarCommand;
import com.dndcrowler.dnd_backend.domain.model.User.User;

public interface UserAvatarUseCase {

	User updateAvatar(UpdateAvatarCommand command);

	AvatarContent getAvatar(Long currentUserId);

	User deleteAvatar(Long currentUserId);
}
