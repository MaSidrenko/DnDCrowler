package com.dndcrowler.dnd_backend.domain.model.PasswordReset;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.time.Instant;

import org.junit.jupiter.api.Test;

import com.dndcrowler.dnd_backend.domain.exception.passwordReset.InvalidPasswordResetTokenException;

class PasswordResetTokenTest {
	private static final Instant NOW =
			Instant.parse("2026-01-01T10:00:00Z");

	@Test
	void createsUnusedToken() {
		PasswordResetToken token = PasswordResetToken.create(
				42L,
				"hash",
				NOW,
				NOW.plusSeconds(300));

		assertNull(token.id());
		assertNull(token.usedAt());
		assertEquals(0, token.failedAttempts());
		assertTrue(token.canBeUsedAt(NOW));
	}

	@Test
	void blocksExpiredAndUsedTokens() {
		PasswordResetToken expired = token(
				NOW.minusSeconds(301),
				NOW.minusSeconds(1),
				null,
				0);
		PasswordResetToken used = token(
				NOW.minusSeconds(60),
				NOW.plusSeconds(240),
				NOW.minusSeconds(1),
				0);

		assertFalse(expired.canBeUsedAt(NOW));
		assertFalse(used.canBeUsedAt(NOW));
	}

	@Test
	void locksTokenAfterFiveFailedAttempts() {
		PasswordResetToken token = token(
				NOW,
				NOW.plusSeconds(300),
				null,
				0);

		for (int attempt = 0;
				attempt < PasswordResetToken.MAX_FAILED_ATTEMPTS;
				attempt++) {
			token = token.registerFailedAttempt();
		}

		assertEquals(5, token.failedAttempts());
		assertFalse(token.canBeUsedAt(NOW.plusSeconds(1)));
	}

	@Test
	void marksUsableTokenAsUsed() {
		PasswordResetToken used = token(
				NOW,
				NOW.plusSeconds(300),
				null,
				0).markAsUsed(NOW.plusSeconds(10));

		assertNotNull(used.usedAt());
		assertFalse(used.canBeUsedAt(NOW.plusSeconds(11)));
	}

	@Test
	void validatesTokenState() {
		assertThrows(
				InvalidPasswordResetTokenException.class,
				() -> PasswordResetToken.create(
						0L,
						"hash",
						NOW,
						NOW.plusSeconds(1)));
		assertThrows(
				InvalidPasswordResetTokenException.class,
				() -> PasswordResetToken.create(
						1L,
						" ",
						NOW,
						NOW.plusSeconds(1)));
		assertThrows(
				InvalidPasswordResetTokenException.class,
				() -> PasswordResetToken.create(
						1L,
						"hash",
						NOW,
						NOW));
	}

	private PasswordResetToken token(
			Instant createdAt,
			Instant expiresAt,
			Instant usedAt,
			int failedAttempts) {
		return new PasswordResetToken(
				10L,
				42L,
				"hash",
				createdAt,
				expiresAt,
				usedAt,
				failedAttempts);
	}
}
