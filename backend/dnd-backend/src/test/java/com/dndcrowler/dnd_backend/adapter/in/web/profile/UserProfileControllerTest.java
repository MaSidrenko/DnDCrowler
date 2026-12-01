package com.dndcrowler.dnd_backend.adapter.in.web.profile;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.time.Instant;
import java.util.List;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.security.core.Authentication;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.web.context.SecurityContextRepository;
import org.springframework.security.web.method.annotation.AuthenticationPrincipalArgumentResolver;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

import com.dndcrowler.dnd_backend.adapter.in.web.security.AuthenticatedUserPrincipal;
import com.dndcrowler.dnd_backend.application.model.AvatarContent;
import com.dndcrowler.dnd_backend.application.port.in.UserAvatarUseCase;
import com.dndcrowler.dnd_backend.application.port.in.UserProfileUseCase;
import com.dndcrowler.dnd_backend.application.port.in.command.User.UpdateAvatarCommand;
import com.dndcrowler.dnd_backend.application.port.in.command.User.UpdateProfileCommand;
import com.dndcrowler.dnd_backend.application.service.exception.AvatarNotFoundException;
import com.dndcrowler.dnd_backend.domain.model.User.User;
import com.dndcrowler.dnd_backend.domain.model.User.UserRole;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

@ExtendWith(MockitoExtension.class)
class UserProfileControllerTest {
	private static final Long USER_ID = 42L;

	@Mock
	UserProfileUseCase profileUseCase;

	@Mock
	UserAvatarUseCase avatarUseCase;

	@Mock
	SecurityContextRepository securityContextRepository;

	MockMvc mockMvc;
	Authentication authentication;

	@BeforeEach
	void setUp() {
		AuthenticatedUserPrincipal principal = new AuthenticatedUserPrincipal(
				USER_ID,
				"alice",
				"alice@example.com",
				UserRole.USER);
		authentication = UsernamePasswordAuthenticationToken.authenticated(
				principal,
				null,
				List.of(new SimpleGrantedAuthority("ROLE_USER")));
		SecurityContext context = SecurityContextHolder.createEmptyContext();
		context.setAuthentication(authentication);
		SecurityContextHolder.setContext(context);

		mockMvc = MockMvcBuilders.standaloneSetup(
				new UserProfileController(
						profileUseCase,
						avatarUseCase,
						securityContextRepository))
				.setControllerAdvice(new UserProfileExceptionHandler())
				.setCustomArgumentResolvers(
						new AuthenticationPrincipalArgumentResolver())
				.build();
	}

	@AfterEach
	void clearSecurityContext() {
		SecurityContextHolder.clearContext();
	}

	@Test
	void returnsFreshProfileForAuthenticatedUser() throws Exception {
		when(profileUseCase.getMyProfile(USER_ID))
				.thenReturn(user("alice", "users/42/avatar.png"));

		mockMvc.perform(get("/api/users/me"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.userId").value(USER_ID))
				.andExpect(jsonPath("$.username").value("alice"))
				.andExpect(jsonPath("$.email").value("alice@example.com"))
				.andExpect(jsonPath("$.role").value("USER"))
				.andExpect(jsonPath("$.avatarUrl")
						.value("/api/users/me/avatar"))
				.andExpect(jsonPath("$.emailVerified").value(true));

		verify(profileUseCase).getMyProfile(USER_ID);
	}

	@Test
	void updatesProfileForPrincipalAndRefreshesSessionContext()
			throws Exception {
		when(profileUseCase.updateMyProfile(any(UpdateProfileCommand.class)))
				.thenReturn(user("aria", null));

		mockMvc.perform(put("/api/users/me")
				.principal(authentication)
				.contentType(MediaType.APPLICATION_JSON)
				.content("""
						{"username":"aria"}
						"""))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.userId").value(USER_ID))
				.andExpect(jsonPath("$.username").value("aria"))
				.andExpect(jsonPath("$.avatarUrl").doesNotExist());

		ArgumentCaptor<UpdateProfileCommand> commandCaptor =
				ArgumentCaptor.forClass(UpdateProfileCommand.class);
		verify(profileUseCase).updateMyProfile(commandCaptor.capture());
		assertEquals(USER_ID, commandCaptor.getValue().currentUserId());
		assertEquals("aria", commandCaptor.getValue().username());

		ArgumentCaptor<SecurityContext> contextCaptor =
				ArgumentCaptor.forClass(SecurityContext.class);
		verify(securityContextRepository).saveContext(
				contextCaptor.capture(),
				any(HttpServletRequest.class),
				any(HttpServletResponse.class));
		AuthenticatedUserPrincipal refreshed =
				(AuthenticatedUserPrincipal) contextCaptor.getValue()
						.getAuthentication()
						.getPrincipal();
		assertEquals("aria", refreshed.username());
	}

	@Test
	void rejectsBlankUsernameBeforeUseCase() throws Exception {
		mockMvc.perform(put("/api/users/me")
				.contentType(MediaType.APPLICATION_JSON)
				.content("""
						{"username":" "}
						"""))
				.andExpect(status().isBadRequest());

		verifyNoInteractions(profileUseCase);
	}

	@Test
	void uploadsAvatarForAuthenticatedUser() throws Exception {
		byte[] image = png();
		MockMultipartFile file = new MockMultipartFile(
				"file",
				"avatar.png",
				"image/png",
				image);
		when(avatarUseCase.updateAvatar(any(UpdateAvatarCommand.class)))
				.thenReturn(user("alice", "users/42/new.png"));

		mockMvc.perform(multipart("/api/users/me/avatar")
				.file(file)
				.with(request -> {
					request.setMethod("PUT");
					return request;
				}))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.avatarUrl")
						.value("/api/users/me/avatar"));

		ArgumentCaptor<UpdateAvatarCommand> commandCaptor =
				ArgumentCaptor.forClass(UpdateAvatarCommand.class);
		verify(avatarUseCase).updateAvatar(commandCaptor.capture());
		assertEquals(USER_ID, commandCaptor.getValue().currentUserId());
		assertEquals("image/png", commandCaptor.getValue().contentType());
	}

	@Test
	void returnsAvatarBytesWithStoredContentType() throws Exception {
		when(avatarUseCase.getAvatar(USER_ID))
				.thenReturn(new AvatarContent(png(), "image/png"));

		mockMvc.perform(get("/api/users/me/avatar"))
				.andExpect(status().isOk())
				.andExpect(content().contentType("image/png"))
				.andExpect(content().bytes(png()))
				.andExpect(header().string(
						"Cache-Control",
						"no-store"));
	}

	@Test
	void returnsNotFoundWhenAvatarDoesNotExist() throws Exception {
		when(avatarUseCase.getAvatar(USER_ID))
				.thenThrow(new AvatarNotFoundException());

		mockMvc.perform(get("/api/users/me/avatar"))
				.andExpect(status().isNotFound())
				.andExpect(jsonPath("$.status").value(404));
	}

	@Test
	void deletesAvatarForAuthenticatedUser() throws Exception {
		when(avatarUseCase.deleteAvatar(USER_ID))
				.thenReturn(user("alice", null));

		mockMvc.perform(delete("/api/users/me/avatar"))
				.andExpect(status().isNoContent());

		verify(avatarUseCase).deleteAvatar(USER_ID);
	}

	private User user(String username, String avatarKey) {
		Instant now = Instant.parse("2026-01-01T10:00:00Z");
		return new User(
				USER_ID,
				username,
				"alice@example.com",
				UserRole.USER,
				avatarKey,
				now,
				now,
				now);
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
