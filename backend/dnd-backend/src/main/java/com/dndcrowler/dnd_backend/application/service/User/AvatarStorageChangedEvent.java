package com.dndcrowler.dnd_backend.application.service.User;

public record AvatarStorageChangedEvent(
	String previousKey,
	String newKey
) {
	
}
