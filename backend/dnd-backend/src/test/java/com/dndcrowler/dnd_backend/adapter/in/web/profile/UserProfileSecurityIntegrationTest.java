package com.dndcrowler.dnd_backend.adapter.in.web.profile;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.List;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.testcontainers.service.connection.ServiceConnection;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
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

@Testcontainers
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class UserProfileSecurityIntegrationTest {
	@Container
	@ServiceConnection
	static PostgreSQLContainer postgreSQLContainer =
			new PostgreSQLContainer("postgres:18")
					.withDatabaseName("testdb")
					.withUsername("testuser")
					.withPassword("testpass");

	private final MockMvc mockMvc;

	@Autowired
	UserProfileSecurityIntegrationTest(MockMvc mockMvc) {
		this.mockMvc = mockMvc;
	}

	@Test
	void rejectsAnonymousProfileAccess() throws Exception {
		mockMvc.perform(get("/api/users/me"))
				.andExpect(status().isUnauthorized());
	}

	@Test
	void rejectsProfileUpdateWithoutCsrf() throws Exception {
		mockMvc.perform(put("/api/users/me")
				.session(authenticatedSession())
				.contentType(MediaType.APPLICATION_JSON)
				.content("""
						{"username":"aria"}
						"""))
				.andExpect(status().isForbidden());
	}

	@Test
	void rejectsAnonymousPasswordChange() throws Exception {
		mockMvc.perform(put("/api/users/me/password")
				.contentType(MediaType.APPLICATION_JSON)
				.content("""
						{
						  "currentPassword":"current123",
						  "newPassword":"new-password"
						}
						"""))
				.andExpect(status().isForbidden());
	}

	@Test
	void rejectsPasswordChangeWithoutCsrf() throws Exception {
		mockMvc.perform(put("/api/users/me/password")
				.session(authenticatedSession())
				.contentType(MediaType.APPLICATION_JSON)
				.content("""
						{
						  "currentPassword":"current123",
						  "newPassword":"new-password"
						}
						"""))
				.andExpect(status().isForbidden());
	}

	private MockHttpSession authenticatedSession() {
		AuthenticatedUserPrincipal principal =
				new AuthenticatedUserPrincipal(
						42L,
						"alice",
						"alice@example.com",
						UserRole.USER);
		var authentication =
				UsernamePasswordAuthenticationToken.authenticated(
						principal,
						null,
						List.of(new SimpleGrantedAuthority("ROLE_USER")));
		SecurityContext context =
				SecurityContextHolder.createEmptyContext();
		context.setAuthentication(authentication);

		MockHttpSession session = new MockHttpSession();
		session.setAttribute(
				HttpSessionSecurityContextRepository
						.SPRING_SECURITY_CONTEXT_KEY,
				context);
		return session;
	}
}
