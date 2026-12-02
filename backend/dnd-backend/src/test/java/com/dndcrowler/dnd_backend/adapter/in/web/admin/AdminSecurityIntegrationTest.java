package com.dndcrowler.dnd_backend.adapter.in.web.admin;

import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.time.OffsetDateTime;
import java.util.List;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.testcontainers.service.connection.ServiceConnection;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.web.context.HttpSessionSecurityContextRepository;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;
import org.testcontainers.postgresql.PostgreSQLContainer;

import com.dndcrowler.dnd_backend.adapter.in.web.security.AuthenticatedUserPrincipal;
import com.dndcrowler.dnd_backend.domain.model.User.UserRole;
import com.dndcrowler.dnd_backend.domain.model.User.UserStatus;

@Testcontainers
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class AdminSecurityIntegrationTest {
	@Container
	@ServiceConnection
	static PostgreSQLContainer postgres = new PostgreSQLContainer("postgres:18")
			.withDatabaseName("testdb")
			.withUsername("testuser")
			.withPassword("testpass");

	private final MockMvc mockMvc;
	private final JdbcTemplate jdbcTemplate;

	@Autowired
	AdminSecurityIntegrationTest(MockMvc mockMvc, JdbcTemplate jdbcTemplate) {
		this.mockMvc = mockMvc;
		this.jdbcTemplate = jdbcTemplate;
	}

	@BeforeEach
	void cleanDatabase() {
		jdbcTemplate.update("DELETE FROM moderation_actions");
		jdbcTemplate.update("DELETE FROM users");
	}

	@Test
	void rejectsAnonymousAdministratorRequest() throws Exception {
		mockMvc.perform(get("/api/admin/dashboard"))
				.andExpect(status().isUnauthorized());
	}

	@Test
	void rejectsOrdinaryUser() throws Exception {
		Long userId = insertUser(UserRole.USER, UserStatus.ACTIVE);

		mockMvc.perform(get("/api/admin/dashboard")
				.session(authenticatedSession(userId, UserRole.USER)))
				.andExpect(status().isForbidden());
	}

	@Test
	void allowsActiveAdministrator() throws Exception {
		Long adminId = insertUser(UserRole.ADMIN, UserStatus.ACTIVE);

		mockMvc.perform(get("/api/admin/dashboard")
				.session(authenticatedSession(adminId, UserRole.ADMIN)))
				.andExpect(status().isOk());
	}

	@Test
	void blockedAdministratorReceivesForbiddenAndLosesSession() throws Exception {
		Long adminId = insertUser(UserRole.ADMIN, UserStatus.BLOCKED);
		MockHttpSession session = authenticatedSession(adminId, UserRole.ADMIN);

		mockMvc.perform(get("/api/admin/dashboard").session(session))
				.andExpect(status().isForbidden());

		assertTrue(session.isInvalid());
	}

	@Test
	void changingAdministrativeRequestRequiresCsrf() throws Exception {
		Long adminId = insertUser(UserRole.ADMIN, UserStatus.ACTIVE);
		Long userId = insertUser(UserRole.USER, UserStatus.ACTIVE);

		mockMvc.perform(post("/api/admin/users/{userId}/block", userId)
				.session(authenticatedSession(adminId, UserRole.ADMIN))
				.contentType(MediaType.APPLICATION_JSON)
				.content("""
						{"reason":"spam"}
						"""))
				.andExpect(status().isForbidden());
	}

	private Long insertUser(UserRole role, UserStatus status) {
		OffsetDateTime now = OffsetDateTime.now();
		return jdbcTemplate.queryForObject("""
				INSERT INTO users (
				    username, email, role, account_status,
				    moderation_reason, blocked_at,
				    created_at, updated_at, email_verified_at
				)
				VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
				RETURNING id
				""",
				Long.class,
				"user-" + role + "-" + status + "-" + System.nanoTime(),
				System.nanoTime() + "@example.com",
				role.name(),
				status.name(),
				status == UserStatus.BLOCKED ? "reason" : null,
				status == UserStatus.BLOCKED ? now : null,
				now,
				now,
				now);
	}

	private MockHttpSession authenticatedSession(Long userId, UserRole role) {
		AuthenticatedUserPrincipal principal = new AuthenticatedUserPrincipal(
				userId,
				"user-" + userId,
				"user-" + userId + "@example.com",
				role);
		var authentication = UsernamePasswordAuthenticationToken.authenticated(
				principal,
				null,
				List.of(new SimpleGrantedAuthority("ROLE_" + role.name())));
		SecurityContext context = SecurityContextHolder.createEmptyContext();
		context.setAuthentication(authentication);

		MockHttpSession session = new MockHttpSession();
		session.setAttribute(
				HttpSessionSecurityContextRepository.SPRING_SECURITY_CONTEXT_KEY,
				context);
		return session;
	}
}
