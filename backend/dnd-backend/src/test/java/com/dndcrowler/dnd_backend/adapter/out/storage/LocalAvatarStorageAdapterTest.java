package com.dndcrowler.dnd_backend.adapter.out.storage;

import static org.junit.jupiter.api.Assertions.assertArrayEquals;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.nio.file.Files;
import java.nio.file.Path;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;

import com.dndcrowler.dnd_backend.application.model.AvatarContent;
import com.dndcrowler.dnd_backend.application.service.exception.AvatarNotFoundException;
import com.dndcrowler.dnd_backend.application.service.exception.AvatarStorageException;

class LocalAvatarStorageAdapterTest {
	@TempDir
	Path storageRoot;

	LocalAvatarStorageAdapter adapter;

	@BeforeEach
	void setUp() {
		adapter = new LocalAvatarStorageAdapter(storageRoot.toString());
	}

	@Test
	void storesAndLoadsAvatar() {
		byte[] content = png();

		String key = adapter.store(42L, content, "image/png");
		AvatarContent loaded = adapter.load(key);

		assertTrue(key.startsWith("users/42/"));
		assertTrue(key.endsWith(".png"));
		assertTrue(Files.isRegularFile(storageRoot.resolve(key)));
		assertArrayEquals(content, loaded.content());
		assertEquals("image/png", loaded.contentType());
	}

	@Test
	void createsUniqueKeysForSuccessiveUploads() {
		String first = adapter.store(42L, png(), "image/png");
		String second = adapter.store(42L, png(), "image/png");

		assertNotEquals(first, second);
		assertTrue(Files.exists(storageRoot.resolve(first)));
		assertTrue(Files.exists(storageRoot.resolve(second)));
	}

	@Test
	void deletesStoredAvatarIdempotently() {
		String key = adapter.store(42L, png(), "image/png");

		adapter.delete(key);
		adapter.delete(key);

		assertFalse(Files.exists(storageRoot.resolve(key)));
	}

	@Test
	void reportsMissingAvatar() {
		assertThrows(
				AvatarNotFoundException.class,
				() -> adapter.load("users/42/missing.png"));
	}

	@Test
	void rejectsKeysOutsideStorageRoot() {
		assertThrows(
				AvatarStorageException.class,
				() -> adapter.load("../../outside.png"));
		assertThrows(
				AvatarStorageException.class,
				() -> adapter.delete("../../outside.png"));
	}

	@Test
	void preservesContentTypeForEverySupportedExtension() {
		String jpegKey = adapter.store(
				42L,
				new byte[] {(byte) 0xFF, (byte) 0xD8, (byte) 0xFF},
				"image/jpeg");
		String webpKey = adapter.store(
				42L,
				new byte[] {
						'R', 'I', 'F', 'F',
						0, 0, 0, 0,
						'W', 'E', 'B', 'P'
				},
				"image/webp");

		assertEquals("image/jpeg", adapter.load(jpegKey).contentType());
		assertEquals("image/webp", adapter.load(webpKey).contentType());
	}

	private byte[] png() {
		return new byte[] {
				(byte) 0x89,
				'P', 'N', 'G',
				0x0D, 0x0A, 0x1A, 0x0A,
				0x00
		};
	}
}
