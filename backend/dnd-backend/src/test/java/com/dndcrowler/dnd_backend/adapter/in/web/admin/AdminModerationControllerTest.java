package com.dndcrowler.dnd_backend.adapter.in.web.admin;

import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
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
import org.springframework.aop.framework.ProxyFactory;
import org.springframework.http.MediaType;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.web.method.annotation.AuthenticationPrincipalArgumentResolver;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.validation.beanvalidation.LocalValidatorFactoryBean;
import org.springframework.validation.beanvalidation.MethodValidationInterceptor;

import com.dndcrowler.dnd_backend.adapter.in.web.security.AuthenticatedUserPrincipal;
import com.dndcrowler.dnd_backend.application.model.AdminDashboard;
import com.dndcrowler.dnd_backend.application.model.PageResult;
import com.dndcrowler.dnd_backend.application.port.in.AdminModerationUseCase;
import com.dndcrowler.dnd_backend.application.port.in.command.Admin.AdminModerationCommand;
import com.dndcrowler.dnd_backend.application.port.in.query.AdminUserSearchCriteria;
import com.dndcrowler.dnd_backend.application.service.exception.AdminAccessDeniedException;
import com.dndcrowler.dnd_backend.application.service.exception.UserNotFoundException;
import com.dndcrowler.dnd_backend.domain.exception.user.InvalidUserModerationStateException;
import com.dndcrowler.dnd_backend.domain.model.User.User;
import com.dndcrowler.dnd_backend.domain.model.User.UserRole;
import com.dndcrowler.dnd_backend.domain.model.User.UserStatus;

@ExtendWith(MockitoExtension.class)
class AdminModerationControllerTest {
	private static final Long ADMIN_ID = 1L;
	private static final Long USER_ID = 2L;
	private static final Instant NOW = Instant.parse("2026-01-01T00:00:00Z");

	@Mock
	AdminModerationUseCase useCase;

	private MockMvc mockMvc;

	@BeforeEach
	void setUp() {
		AuthenticatedUserPrincipal principal = new AuthenticatedUserPrincipal(
				ADMIN_ID, "admin", "admin@example.com", UserRole.ADMIN);
		var authentication = UsernamePasswordAuthenticationToken.authenticated(
				principal,
				null,
				List.of(new SimpleGrantedAuthority("ROLE_ADMIN")));
		SecurityContext context = SecurityContextHolder.createEmptyContext();
		context.setAuthentication(authentication);
		SecurityContextHolder.setContext(context);

		var validator = new LocalValidatorFactoryBean();
		validator.afterPropertiesSet();
		var proxyFactory = new ProxyFactory(new AdminModerationController(useCase));
		proxyFactory.setProxyTargetClass(true);
		proxyFactory.addAdvice(new MethodValidationInterceptor(
				(jakarta.validation.Validator) validator));
		var controller = (AdminModerationController) proxyFactory.getProxy();

		mockMvc = MockMvcBuilders.standaloneSetup(controller)
				.setControllerAdvice(new AdminModerationExceptionHandler())
				.setCustomArgumentResolvers(
						new AuthenticationPrincipalArgumentResolver())
				.setValidator(validator)
				.build();
	}

	@AfterEach
	void clearSecurityContext() {
		SecurityContextHolder.clearContext();
	}

	@Test
	void returnsDashboard() throws Exception {
		when(useCase.getDashboard(ADMIN_ID))
				.thenReturn(new AdminDashboard(10, 8, 2, 6, 5, 1));

		mockMvc.perform(get("/api/admin/dashboard"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.totalUsers").value(10))
				.andExpect(jsonPath("$.blockedUsers").value(2))
				.andExpect(jsonPath("$.hiddenCampaigns").value(1));

		verify(useCase).getDashboard(ADMIN_ID);
	}

	@Test
	void mapsUserSearchAndPagination() throws Exception {
		when(useCase.searchUsers(eq(ADMIN_ID), org.mockito.ArgumentMatchers.any()))
				.thenReturn(new PageResult<>(List.of(user(UserStatus.ACTIVE)), 1, 5, 6, 2));

		mockMvc.perform(get("/api/admin/users")
				.param("query", "alice")
				.param("status", "ACTIVE")
				.param("role", "USER")
				.param("page", "1")
				.param("size", "5"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.content[0].id").value(USER_ID))
				.andExpect(jsonPath("$.page").value(1))
				.andExpect(jsonPath("$.size").value(5))
				.andExpect(jsonPath("$.totalElements").value(6));

		ArgumentCaptor<AdminUserSearchCriteria> criteria =
				ArgumentCaptor.forClass(AdminUserSearchCriteria.class);
		verify(useCase).searchUsers(eq(ADMIN_ID), criteria.capture());
		org.junit.jupiter.api.Assertions.assertEquals("alice", criteria.getValue().query());
		org.junit.jupiter.api.Assertions.assertEquals(UserStatus.ACTIVE, criteria.getValue().status());
		org.junit.jupiter.api.Assertions.assertEquals(UserRole.USER, criteria.getValue().role());
	}

	@Test
	void blocksUserWithAuthenticatedAdministratorId() throws Exception {
		when(useCase.blockUser(eq(USER_ID), org.mockito.ArgumentMatchers.any()))
				.thenReturn(user(UserStatus.BLOCKED));

		mockMvc.perform(post("/api/admin/users/{userId}/block", USER_ID)
				.contentType(MediaType.APPLICATION_JSON)
				.content("""
						{"reason":"  spam  "}
						"""))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.accountStatus").value("BLOCKED"));

		ArgumentCaptor<AdminModerationCommand> command =
				ArgumentCaptor.forClass(AdminModerationCommand.class);
		verify(useCase).blockUser(eq(USER_ID), command.capture());
		org.junit.jupiter.api.Assertions.assertEquals(ADMIN_ID, command.getValue().currentAdminId());
		org.junit.jupiter.api.Assertions.assertEquals("spam", command.getValue().reason());
	}

	@Test
	void rejectsBlankModerationReason() throws Exception {
		mockMvc.perform(post("/api/admin/users/{userId}/block", USER_ID)
				.contentType(MediaType.APPLICATION_JSON)
				.content("""
						{"reason":"   "}
						"""))
				.andExpect(status().isBadRequest());

		verifyNoInteractions(useCase);
	}

	@Test
	void mapsMissingUserTo404() throws Exception {
		when(useCase.getUser(USER_ID, ADMIN_ID))
				.thenThrow(new UserNotFoundException(USER_ID));

		mockMvc.perform(get("/api/admin/users/{userId}", USER_ID))
				.andExpect(status().isNotFound())
				.andExpect(jsonPath("$.detail").value("User not found: id=2"));
	}

	@Test
	void mapsAdministrativeAccessFailureTo403() throws Exception {
		when(useCase.getDashboard(ADMIN_ID))
				.thenThrow(new AdminAccessDeniedException());

		mockMvc.perform(get("/api/admin/dashboard"))
				.andExpect(status().isForbidden());
	}

	@Test
	void mapsInvalidModerationStateTo409() throws Exception {
		when(useCase.blockUser(eq(USER_ID), org.mockito.ArgumentMatchers.any()))
				.thenThrow(new InvalidUserModerationStateException(
						"User is already blocked"));

		mockMvc.perform(post("/api/admin/users/{userId}/block", USER_ID)
				.contentType(MediaType.APPLICATION_JSON)
				.content("""
						{"reason":"spam"}
						"""))
				.andExpect(status().isConflict());
	}

	private User user(UserStatus status) {
		return new User(
				USER_ID,
				"alice",
				"alice@example.com",
				UserRole.USER,
				null,
				status,
				status == UserStatus.BLOCKED ? "spam" : null,
				status == UserStatus.BLOCKED ? NOW : null,
				NOW,
				NOW,
				NOW);
	}
}
