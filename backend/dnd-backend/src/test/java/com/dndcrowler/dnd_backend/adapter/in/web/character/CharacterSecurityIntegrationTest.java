package com.dndcrowler.dnd_backend.adapter.in.web.character;

import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.testcontainers.service.connection.ServiceConnection;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.security.web.csrf.CsrfToken;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;
import org.testcontainers.postgresql.PostgreSQLContainer;

import com.dndcrowler.dnd_backend.adapter.in.web.auth.CsrfData;

@Testcontainers
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class CharacterSecurityIntegrationTest {
	@Container
	@ServiceConnection
	static PostgreSQLContainer postgreSQLContainer = new PostgreSQLContainer("postgres:18")
			.withDatabaseName("testdb")
			.withUsername("testuser")
			.withPassword("testpass");

	private final MockMvc mockMvc;

	@Autowired
	CharacterSecurityIntegrationTest(MockMvc mockMvc) {
		this.mockMvc = mockMvc;
	}

	@Test
	void allowsAnonymousUserToSearchPublicCharacters() throws Exception {
		mockMvc.perform(get("/api/characters/public"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$").isArray());
	}

	@Test
	void allowsAnonymousUserToRequestPublicCharacterById() throws Exception {
		mockMvc.perform(get("/api/characters/public/{characterId}", 999L))
				.andExpect(status().isNotFound())
				.andExpect(jsonPath("$.status").value(404));
	}

	@Test
	void rejectsAnonymousAccessToPrivateCharacterEndpoint() throws Exception {
		mockMvc.perform(get("/api/characters/{characterId}", 999L))
				.andExpect(status().isUnauthorized());
	}

	@Test
	void rejectsAnonymousCharacterCreationEvenWithValidCsrf() throws Exception {
		CsrfData csrf = obtainCsrf();

		mockMvc.perform(post("/api/characters")
				.session(csrf.session())
				.header(csrf.headerName(), csrf.token())
				.contentType(MediaType.APPLICATION_JSON)
				.content(validRequestJson()))
				.andExpect(status().isUnauthorized());
	}

	private CsrfData obtainCsrf() throws Exception {
		MvcResult result = mockMvc.perform(get("/api/auth/csrf"))
				.andExpect(status().isOk())
				.andReturn();

		CsrfToken token = (CsrfToken) result.getRequest()
				.getAttribute(CsrfToken.class.getName());
		MockHttpSession session = (MockHttpSession) result.getRequest().getSession(false);

		assertNotNull(token);
		assertNotNull(session);

		return new CsrfData(session, token.getHeaderName(), token.getToken());
	}

	private String validRequestJson() {
		return """
				{
				  "name": "Aria",
				  "description": "Test character",
				  "race": "ELF",
				  "abilityScores": {
				    "strength": 10,
				    "dexterity": 12,
				    "constitution": 14,
				    "intelligence": 16,
				    "wisdom": 11,
				    "charisma": 13
				  },
				  "skills": [],
				  "characterClass": "WIZARD",
				  "visibility": "PUBLIC"
				}
				""";
	}
}
