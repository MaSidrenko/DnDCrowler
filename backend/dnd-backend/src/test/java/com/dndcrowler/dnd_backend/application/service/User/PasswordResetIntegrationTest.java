package com.dndcrowler.dnd_backend.application.service.User;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.verify;

import java.sql.Timestamp;
import java.time.Instant;
import java.util.UUID;

import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.testcontainers.service.connection.ServiceConnection;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;
import org.testcontainers.postgresql.PostgreSQLContainer;

import com.dndcrowler.dnd_backend.application.port.in.ConfirmPasswordResetUseCase;
import com.dndcrowler.dnd_backend.application.port.in.ChangePasswordUseCase;
import com.dndcrowler.dnd_backend.application.port.in.RequestPasswordResetUseCase;
import com.dndcrowler.dnd_backend.application.port.in.command.User.ChangePasswordCommand;
import com.dndcrowler.dnd_backend.application.port.in.command.User.ConfirmPasswordResetCommand;
import com.dndcrowler.dnd_backend.application.port.in.command.User.RequestPasswordResetCommand;
import com.dndcrowler.dnd_backend.application.port.out.Password.PasswordResetEmailSenderPort;

@Testcontainers
@SpringBootTest
@ActiveProfiles("test")
@MockitoBean(types = PasswordResetEmailSenderPort.class)
class PasswordResetIntegrationTest {
	@Container
	@ServiceConnection
	static PostgreSQLContainer postgreSQLContainer =
			new PostgreSQLContainer("postgres:18")
					.withDatabaseName("testdb")
					.withUsername("testuser")
					.withPassword("testpass");

	private final RequestPasswordResetUseCase requestUseCase;
	private final ConfirmPasswordResetUseCase confirmUseCase;
	private final ChangePasswordUseCase changePasswordUseCase;
	private final PasswordResetEmailSenderPort emailSender;
	private final JdbcTemplate jdbcTemplate;

	@Autowired
	PasswordResetIntegrationTest(
			RequestPasswordResetUseCase requestUseCase,
			ConfirmPasswordResetUseCase confirmUseCase,
			ChangePasswordUseCase changePasswordUseCase,
			PasswordResetEmailSenderPort emailSender,
			JdbcTemplate jdbcTemplate) {
		this.requestUseCase = requestUseCase;
		this.confirmUseCase = confirmUseCase;
		this.changePasswordUseCase = changePasswordUseCase;
		this.emailSender = emailSender;
		this.jdbcTemplate = jdbcTemplate;
	}

	@Test
	void changesStoredPasswordAfterCheckingCurrentPassword() {
		String email = "change-" + UUID.randomUUID() + "@example.com";
		String currentPassword = "current-password";
		String newPassword = "changed-password";
		Long userId = insertVerifiedUser(email, currentPassword);

		changePasswordUseCase.changePassword(new ChangePasswordCommand(
				userId,
				currentPassword,
				newPassword));

		String passwordHash = jdbcTemplate.queryForObject(
				"""
				SELECT password_hash
				FROM password_credentials
				WHERE user_id = ?
				""",
				String.class,
				userId);
		BCryptPasswordEncoder encoder = new BCryptPasswordEncoder();
		assertFalse(encoder.matches(currentPassword, passwordHash));
		assertTrue(encoder.matches(newPassword, passwordHash));
	}

	@Test
	void issuesCodeAndResetsStoredPassword() {
		String email = "reset-" + UUID.randomUUID() + "@example.com";
		String oldPassword = "old-password";
		String newPassword = "new-password";
		Long userId = insertVerifiedUser(email, oldPassword);

		requestUseCase.requestPasswordReset(
				new RequestPasswordResetCommand(email));

		ArgumentCaptor<String> codeCaptor =
				ArgumentCaptor.forClass(String.class);
		verify(emailSender).sendPasswordResetCode(
				eq(email),
				codeCaptor.capture());
		String code = codeCaptor.getValue();
		assertTrue(code.matches("\\d{6}"));

		String tokenHash = jdbcTemplate.queryForObject(
				"""
				SELECT token_hash
				FROM password_reset_tokens
				WHERE user_id = ?
				ORDER BY id DESC
				LIMIT 1
				""",
				String.class,
				userId);
		assertNotEquals(code, tokenHash);
		assertTrue(new BCryptPasswordEncoder().matches(code, tokenHash));

		assertTrue(confirmUseCase.confirmPasswordReset(
				new ConfirmPasswordResetCommand(
						email,
						code,
						newPassword)));

		String passwordHash = jdbcTemplate.queryForObject(
				"""
				SELECT password_hash
				FROM password_credentials
				WHERE user_id = ?
				""",
				String.class,
				userId);
		BCryptPasswordEncoder encoder = new BCryptPasswordEncoder();
		assertFalse(encoder.matches(oldPassword, passwordHash));
		assertTrue(encoder.matches(newPassword, passwordHash));

		Timestamp usedAt = jdbcTemplate.queryForObject(
				"""
				SELECT used_at
				FROM password_reset_tokens
				WHERE user_id = ?
				ORDER BY id DESC
				LIMIT 1
				""",
				Timestamp.class,
				userId);
		assertNotNull(usedAt);
		assertFalse(confirmUseCase.confirmPasswordReset(
				new ConfirmPasswordResetCommand(
						email,
						code,
						"another-password")));
	}

	private Long insertVerifiedUser(String email, String password) {
		Instant now = Instant.now();
		Long userId = jdbcTemplate.queryForObject(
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
				"user-" + UUID.randomUUID(),
				email,
				Timestamp.from(now),
				Timestamp.from(now),
				Timestamp.from(now));

		jdbcTemplate.update(
				"""
				INSERT INTO password_credentials (
				    user_id,
				    password_hash,
				    password_changed_at
				)
				VALUES (?, ?, ?)
				""",
				userId,
				new BCryptPasswordEncoder().encode(password),
				Timestamp.from(now));
		return userId;
	}
}
