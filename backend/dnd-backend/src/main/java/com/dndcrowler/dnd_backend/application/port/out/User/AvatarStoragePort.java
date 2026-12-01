package com.dndcrowler.dnd_backend.application.port.out.User;

import com.dndcrowler.dnd_backend.application.model.AvatarContent;

public interface AvatarStoragePort {
	String store(Long userId, byte[] content, String contentType);

	AvatarContent load(String avatarKey);

	void delete(String avatarKey);
}
