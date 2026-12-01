package com.dndcrowler.dnd_backend.application.port.in.command.User;

import java.util.Locale;
import java.util.Set;

import com.dndcrowler.dnd_backend.application.service.exception.InvalidAvatarException;

public record UpdateAvatarCommand(
		Long currentUserId,
		byte[] content,
		String contentType) {
	private static final int MAX_AVATAR_SIZE = 5 * 1024 * 1024;
	private static final Set<String> ALLOWED_CONTENT_TYPES = Set.of(
			"image/jpeg",
			"image/png",
			"image/webp");

	public UpdateAvatarCommand {
		if (currentUserId == null || currentUserId <= 0) {
			throw new IllegalArgumentException(
					"Current user ID must be positive");
		}

		if (contentType == null || contentType.isBlank()) {
			throw new InvalidAvatarException(
					"Avatar content type must not be empty");
		}
		contentType = contentType.toLowerCase(Locale.ROOT);

		if (content == null || content.length == 0) {
			throw new InvalidAvatarException(
					"Avatar content must not be empty");
		}
		if (content.length > MAX_AVATAR_SIZE) {
			throw new InvalidAvatarException(
					"Avatar size must not exceed 5 MB");
		}
		if (!ALLOWED_CONTENT_TYPES.contains(contentType)) {
			throw new InvalidAvatarException(
					"Unsupported avatar content type");
		}
		if (!matchesContentType(content, contentType)) {
			throw new InvalidAvatarException(
					"Avatar content does not match its content type");
		}

		content = content.clone();
	}

	@Override
	public byte[] content() {
		return content.clone();
	}

	private static boolean matchesContentType(
			byte[] content,
			String contentType) {
		return switch (contentType) {
			case "image/jpeg" -> content.length >= 3
					&& unsigned(content[0]) == 0xFF
					&& unsigned(content[1]) == 0xD8
					&& unsigned(content[2]) == 0xFF;
			case "image/png" -> content.length >= 8
					&& unsigned(content[0]) == 0x89
					&& content[1] == 'P'
					&& content[2] == 'N'
					&& content[3] == 'G'
					&& unsigned(content[4]) == 0x0D
					&& unsigned(content[5]) == 0x0A
					&& unsigned(content[6]) == 0x1A
					&& unsigned(content[7]) == 0x0A;
			case "image/webp" -> content.length >= 12
					&& content[0] == 'R'
					&& content[1] == 'I'
					&& content[2] == 'F'
					&& content[3] == 'F'
					&& content[8] == 'W'
					&& content[9] == 'E'
					&& content[10] == 'B'
					&& content[11] == 'P';
			default -> false;
		};
	}

	private static int unsigned(byte value) {
		return Byte.toUnsignedInt(value);
	}
}
