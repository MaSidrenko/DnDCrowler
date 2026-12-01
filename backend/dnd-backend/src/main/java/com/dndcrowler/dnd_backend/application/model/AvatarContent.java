package com.dndcrowler.dnd_backend.application.model;

public record AvatarContent(
		byte[] content,
		String contentType) {

	public AvatarContent {
		if (content == null || content.length == 0) {
			throw new IllegalArgumentException(
					"Avatar content must not be empty");
		}
		if (contentType == null || contentType.isBlank()) {
			throw new IllegalArgumentException(
					"Avatar content type must not be empty");
		}
		content = content.clone();
	}

	@Override
	public byte[] content() {
		return content.clone();
	}
}
