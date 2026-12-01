package com.dndcrowler.dnd_backend.application.service.User;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.sql.Timestamp;
import java.time.Instant;
import java.util.Comparator;
import java.util.UUID;
import java.util.concurrent.atomic.AtomicReference;

import org.junit.jupiter.api.AfterAll;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.testcontainers.service.connection.ServiceConnection;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;
import org.testcontainers.postgresql.PostgreSQLContainer;

import com.dndcrowler.dnd_backend.application.port.in.UserAvatarUseCase;
import com.dndcrowler.dnd_backend.application.port.in.command.User.UpdateAvatarCommand;
import com.dndcrowler.dnd_backend.domain.model.User.User;

@Testcontainers
@SpringBootTest
@ActiveProfiles("test")
class UserAvatarIntegrationTest {
	private static final Path STORAGE_ROOT = createStorageRoot();

	@Container
	@ServiceConnection
	static PostgreSQLContainer postgreSQLContainer =
			new PostgreSQLContainer("postgres:18")
					.withDatabaseName("testdb")
					.withUsername("testuser")
					.withPassword("testpass");

	private final UserAvatarUseCase avatarUseCase;
	private final JdbcTemplate jdbcTemplate;
	private final TransactionTemplate transactions;

	@Autowired
	UserAvatarIntegrationTest(
			UserAvatarUseCase avatarUseCase,
			JdbcTemplate jdbcTemplate,
			PlatformTransactionManager transactionManager) {
		this.avatarUseCase = avatarUseCase;
		this.jdbcTemplate = jdbcTemplate;
		this.transactions = new TransactionTemplate(transactionManager);
	}

	@DynamicPropertySource
	static void avatarStorageProperties(
			DynamicPropertyRegistry registry) {
		registry.add(
				"app.avatar.storage-path",
				STORAGE_ROOT::toString);
	}

	@AfterAll
	static void deleteStorageRoot() throws IOException {
		if (!Files.exists(STORAGE_ROOT)) {
			return;
		}

		try (var paths = Files.walk(STORAGE_ROOT)) {
			paths.sorted(Comparator.reverseOrder())
					.forEach(path -> {
						try {
							Files.deleteIfExists(path);
						} catch (IOException exception) {
							throw new IllegalStateException(exception);
						}
					});
		}
	}

	@Test
	void savesAvatarKeyAndFileForUser() {
		Long userId = insertUser();

		User updated = avatarUseCase.updateAvatar(command(userId));

		String storedKey = avatarKey(userId);
		assertEquals(updated.avatarKey(), storedKey);
		assertTrue(Files.isRegularFile(STORAGE_ROOT.resolve(storedKey)));
	}

	@Test
	void deletesPreviousAvatarOnlyAfterCommit() {
		Long userId = insertUser();
		User firstUpdate = avatarUseCase.updateAvatar(command(userId));
		Path previousFile = STORAGE_ROOT.resolve(firstUpdate.avatarKey());
		AtomicReference<String> newKey = new AtomicReference<>();

		transactions.executeWithoutResult(status -> {
			User secondUpdate = avatarUseCase.updateAvatar(command(userId));
			newKey.set(secondUpdate.avatarKey());

			assertTrue(Files.exists(previousFile));
			assertTrue(Files.exists(
					STORAGE_ROOT.resolve(newKey.get())));
		});

		assertFalse(Files.exists(previousFile));
		assertTrue(Files.exists(STORAGE_ROOT.resolve(newKey.get())));
		assertEquals(newKey.get(), avatarKey(userId));
	}

	@Test
	void deletesNewAvatarAndRestoresDatabaseStateAfterRollback() {
		Long userId = insertUser();
		AtomicReference<String> newKey = new AtomicReference<>();

		assertThrows(
				ForcedRollbackException.class,
				() -> transactions.executeWithoutResult(status -> {
					User updated = avatarUseCase.updateAvatar(command(userId));
					newKey.set(updated.avatarKey());
					assertTrue(Files.exists(
							STORAGE_ROOT.resolve(newKey.get())));
					throw new ForcedRollbackException();
				}));

		assertFalse(Files.exists(STORAGE_ROOT.resolve(newKey.get())));
		assertNull(avatarKey(userId));
	}

	private Long insertUser() {
		Instant now = Instant.now();
		String email = "avatar-" + UUID.randomUUID() + "@example.com";
		return jdbcTemplate.queryForObject(
				"""
				INSERT INTO users (
				    username,
				    email,
				    role,
				    created_at,
				    updated_at,
				    email_verified_at
				)
				VALUES (?, ?, 'USER', ?, ?, ?)
				RETURNING id
				""",
				Long.class,
				"avatar-user",
				email,
				Timestamp.from(now),
				Timestamp.from(now),
				Timestamp.from(now));
	}

	private String avatarKey(Long userId) {
		return jdbcTemplate.queryForObject(
				"SELECT avatar_key FROM users WHERE id = ?",
				String.class,
				userId);
	}

	private UpdateAvatarCommand command(Long userId) {
		return new UpdateAvatarCommand(
				userId,
				new byte[] {
						(byte) 0x89,
						'P', 'N', 'G',
						0x0D, 0x0A, 0x1A, 0x0A,
						0x00
				},
				"image/png");
	}

	private static Path createStorageRoot() {
		try {
			return Files.createTempDirectory("dnd-avatar-integration-");
		} catch (IOException exception) {
			throw new IllegalStateException(
					"Failed to create avatar test directory",
					exception);
		}
	}

	private static class ForcedRollbackException
			extends RuntimeException {
	}
}
