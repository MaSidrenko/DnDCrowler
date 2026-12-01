package com.dndcrowler.dnd_backend.adapter.in.web.auth;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.List;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.MediaType;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.web.method.annotation.AuthenticationPrincipalArgumentResolver;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

import com.dndcrowler.dnd_backend.adapter.in.web.profile.ChangePasswordController;
import com.dndcrowler.dnd_backend.adapter.in.web.security.AuthenticatedUserPrincipal;
import com.dndcrowler.dnd_backend.application.port.in.ChangePasswordUseCase;
import com.dndcrowler.dnd_backend.application.port.in.ConfirmPasswordResetUseCase;
import com.dndcrowler.dnd_backend.application.port.in.RequestPasswordResetUseCase;
import com.dndcrowler.dnd_backend.application.port.in.command.User.ChangePasswordCommand;
import com.dndcrowler.dnd_backend.application.port.in.command.User.RequestPasswordResetCommand;
import com.dndcrowler.dnd_backend.application.service.exception.InvalidCurrentPasswordException;
import com.dndcrowler.dnd_backend.application.service.exception.PasswordReuseException;
import com.dndcrowler.dnd_backend.domain.model.User.UserRole;

@ExtendWith(MockitoExtension.class)
class PasswordControllerTest {
	@Mock
	ChangePasswordUseCase changePasswordUseCase;
	@Mock
	RequestPasswordResetUseCase requestPasswordResetUseCase;
	@Mock
	ConfirmPasswordResetUseCase confirmPasswordResetUseCase;

	MockMvc mockMvc;

	@BeforeEach
	void setUp() {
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
		SecurityContextHolder.setContext(context);

		mockMvc = MockMvcBuilders.standaloneSetup(
				new ChangePasswordController(changePasswordUseCase),
				new PasswordResetController(
						requestPasswordResetUseCase,
						confirmPasswordResetUseCase))
				.setControllerAdvice(new PasswordExceptionHandler())
				.setCustomArgumentResolvers(
						new AuthenticationPrincipalArgumentResolver())
				.build();
	}

	@AfterEach
	void clearSecurityContext() {
		SecurityContextHolder.clearContext();
	}

	@Test
	void changesPasswordForAuthenticatedPrincipal() throws Exception {
		mockMvc.perform(put("/api/users/me/password")
				.contentType(MediaType.APPLICATION_JSON)
				.content("""
						{
						  "currentPassword":"current123",
						  "newPassword":"new-password"
						}
						"""))
				.andExpect(status().isNoContent());

		ArgumentCaptor<ChangePasswordCommand> captor =
				ArgumentCaptor.forClass(ChangePasswordCommand.class);
		verify(changePasswordUseCase).changePassword(captor.capture());
		assertEquals(42L, captor.getValue().currentUserId());
		assertEquals("current123", captor.getValue().currentPassword());
		assertEquals("new-password", captor.getValue().newPassword());
	}

	@Test
	void rejectsInvalidNewPasswordBeforeUseCase() throws Exception {
		mockMvc.perform(put("/api/users/me/password")
				.contentType(MediaType.APPLICATION_JSON)
				.content("""
						{
						  "currentPassword":"current123",
						  "newPassword":"short"
						}
						"""))
				.andExpect(status().isBadRequest());

		verifyNoInteractions(changePasswordUseCase);
	}

	@Test
	void returnsBadRequestForWrongCurrentPassword() throws Exception {
		doThrow(new InvalidCurrentPasswordException())
				.when(changePasswordUseCase)
				.changePassword(any());

		mockMvc.perform(put("/api/users/me/password")
				.contentType(MediaType.APPLICATION_JSON)
				.content("""
						{
						  "currentPassword":"wrong-password",
						  "newPassword":"new-password"
						}
						"""))
				.andExpect(status().isBadRequest());
	}

	@Test
	void returnsConflictForReusedPassword() throws Exception {
		doThrow(new PasswordReuseException())
				.when(changePasswordUseCase)
				.changePassword(any());

		mockMvc.perform(put("/api/users/me/password")
				.contentType(MediaType.APPLICATION_JSON)
				.content("""
						{
						  "currentPassword":"current123",
						  "newPassword":"current123"
						}
						"""))
				.andExpect(status().isConflict());
	}

	@Test
	void acceptsPasswordResetRequestWithoutRevealingAccount() throws Exception {
		mockMvc.perform(post("/api/auth/password/reset/request")
				.contentType(MediaType.APPLICATION_JSON)
				.content("""
						{"email":"alice@example.com"}
						"""))
				.andExpect(status().isNoContent());

		verify(requestPasswordResetUseCase).requestPasswordReset(
				new RequestPasswordResetCommand("alice@example.com"));
	}

	@Test
	void confirmsValidPasswordReset() throws Exception {
		when(confirmPasswordResetUseCase.confirmPasswordReset(any()))
				.thenReturn(true);

		mockMvc.perform(post("/api/auth/password/reset/confirm")
				.contentType(MediaType.APPLICATION_JSON)
				.content("""
						{
						  "email":"alice@example.com",
						  "code":"123456",
						  "newPassword":"new-password"
						}
						"""))
				.andExpect(status().isNoContent());
	}

	@Test
	void returnsBadRequestForInvalidOrExpiredResetCode() throws Exception {
		when(confirmPasswordResetUseCase.confirmPasswordReset(any()))
				.thenReturn(false);

		mockMvc.perform(post("/api/auth/password/reset/confirm")
				.contentType(MediaType.APPLICATION_JSON)
				.content("""
						{
						  "email":"alice@example.com",
						  "code":"123456",
						  "newPassword":"new-password"
						}
						"""))
				.andExpect(status().isBadRequest())
				.andExpect(jsonPath("$.detail")
						.value("Password reset code is invalid or expired"));
	}
}
