package com.dndcrowler.dnd_backend.adapter.out.storage;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardOpenOption;
import java.util.UUID;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import com.dndcrowler.dnd_backend.application.model.AvatarContent;
import com.dndcrowler.dnd_backend.application.port.out.User.AvatarStoragePort;
import com.dndcrowler.dnd_backend.application.service.exception.AvatarNotFoundException;
import com.dndcrowler.dnd_backend.application.service.exception.AvatarStorageException;

@Component
public class LocalAvatarStorageAdapter implements AvatarStoragePort {
	private final Path storageRoot;

	public LocalAvatarStorageAdapter(
			@Value("${app.avatar.storage-path:./data/avatars}")
			String storagePath) {
		this.storageRoot = Path.of(storagePath)
				.toAbsolutePath()
				.normalize();

		try {
			Files.createDirectories(storageRoot);
		} catch (IOException exception) {
			throw new AvatarStorageException(
					"Failed to initialize avatar storage",
					exception);
		}
	}

	@Override
	public String store(
			Long userId,
			byte[] content,
			String contentType) {
		String key = "users/%d/%s.%s".formatted(
				userId,
				UUID.randomUUID(),
				extension(contentType));
		Path destination = resolveKey(key);

		try {
			Files.createDirectories(destination.getParent());
			Files.write(
					destination,
					content,
					StandardOpenOption.CREATE_NEW,
					StandardOpenOption.WRITE);
			return key;
		} catch (IOException exception) {
			throw new AvatarStorageException(
					"Failed to store user avatar",
					exception);
		}
	}

	@Override
	public AvatarContent load(String avatarKey) {
		Path source = resolveKey(avatarKey);

		if (!Files.isRegularFile(source)) {
			throw new AvatarNotFoundException();
		}

		try {
			return new AvatarContent(
					Files.readAllBytes(source),
					contentType(source));
		} catch (IOException exception) {
			throw new AvatarStorageException(
					"Failed to read user avatar",
					exception);
		}
	}

	@Override
	public void delete(String avatarKey) {
		Path target = resolveKey(avatarKey);

		try {
			Files.deleteIfExists(target);
		} catch (IOException exception) {
			throw new AvatarStorageException(
					"Failed to delete user avatar",
					exception);
		}
	}

	private Path resolveKey(String avatarKey) {
		if (avatarKey == null || avatarKey.isBlank()) {
			throw new AvatarStorageException(
					"Avatar key must not be empty");
		}

		Path resolved = storageRoot.resolve(avatarKey).normalize();
		if (!resolved.startsWith(storageRoot)) {
			throw new AvatarStorageException("Invalid avatar key");
		}
		return resolved;
	}

	private String extension(String contentType) {
		return switch (contentType) {
			case "image/jpeg" -> "jpg";
			case "image/png" -> "png";
			case "image/webp" -> "webp";
			default -> throw new AvatarStorageException(
					"Unsupported avatar content type");
		};
	}

	private String contentType(Path path) {
		String fileName = path.getFileName().toString();
		int separator = fileName.lastIndexOf('.');
		String extension = separator < 0
				? ""
				: fileName.substring(separator + 1);

		return switch (extension) {
			case "jpg" -> "image/jpeg";
			case "png" -> "image/png";
			case "webp" -> "image/webp";
			default -> throw new AvatarStorageException(
					"Unsupported stored avatar type");
		};
	}
}
