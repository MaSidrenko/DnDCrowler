package com.dndcrowler.dnd_backend.application.port.in.command.User;

import static org.junit.jupiter.api.Assertions.assertArrayEquals;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

import org.junit.jupiter.api.Test;

import com.dndcrowler.dnd_backend.application.service.exception.InvalidAvatarException;

class UpdateAvatarCommandTest {
	private static final Long USER_ID = 42L;

	@Test
	void acceptsSupportedImageTypes() {
		assertEquals(
				"image/jpeg",
				new UpdateAvatarCommand(
						USER_ID,
						jpeg(),
						"IMAGE/JPEG").contentType());
		assertEquals(
				"image/png",
				new UpdateAvatarCommand(
						USER_ID,
						png(),
						"image/png").contentType());
		assertEquals(
				"image/webp",
				new UpdateAvatarCommand(
						USER_ID,
						webp(),
						"image/webp").contentType());
	}

	@Test
	void rejectsInvalidUserId() {
		assertThrows(
				IllegalArgumentException.class,
				() -> new UpdateAvatarCommand(
						null,
						png(),
						"image/png"));
		assertThrows(
				IllegalArgumentException.class,
				() -> new UpdateAvatarCommand(
						0L,
						png(),
						"image/png"));
	}

	@Test
	void rejectsMissingOrOversizedContent() {
		assertThrows(
				InvalidAvatarException.class,
				() -> new UpdateAvatarCommand(
						USER_ID,
						null,
						"image/png"));
		assertThrows(
				InvalidAvatarException.class,
				() -> new UpdateAvatarCommand(
						USER_ID,
						new byte[0],
						"image/png"));
		assertThrows(
				InvalidAvatarException.class,
				() -> new UpdateAvatarCommand(
						USER_ID,
						new byte[5 * 1024 * 1024 + 1],
						"image/png"));
	}

	@Test
	void rejectsMissingUnsupportedOrMismatchedContentType() {
		assertThrows(
				InvalidAvatarException.class,
				() -> new UpdateAvatarCommand(
						USER_ID,
						png(),
						null));
		assertThrows(
				InvalidAvatarException.class,
				() -> new UpdateAvatarCommand(
						USER_ID,
						png(),
						"image/gif"));
		assertThrows(
				InvalidAvatarException.class,
				() -> new UpdateAvatarCommand(
						USER_ID,
						jpeg(),
						"image/png"));
	}

	@Test
	void protectsContentFromExternalMutation() {
		byte[] source = png();
		byte[] expected = source.clone();
		UpdateAvatarCommand command = new UpdateAvatarCommand(
				USER_ID,
				source,
				"image/png");

		source[0] = 0;
		byte[] returned = command.content();
		returned[1] = 0;

		assertArrayEquals(expected, command.content());
	}

	private byte[] jpeg() {
		return new byte[] {
				(byte) 0xFF,
				(byte) 0xD8,
				(byte) 0xFF,
				0x00
		};
	}

	private byte[] png() {
		return new byte[] {
				(byte) 0x89,
				'P', 'N', 'G',
				0x0D, 0x0A, 0x1A, 0x0A,
				0x00
		};
	}

	private byte[] webp() {
		return new byte[] {
				'R', 'I', 'F', 'F',
				0x00, 0x00, 0x00, 0x00,
				'W', 'E', 'B', 'P'
		};
	}
}
