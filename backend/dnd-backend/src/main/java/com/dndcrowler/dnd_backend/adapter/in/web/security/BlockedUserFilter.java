package com.dndcrowler.dnd_backend.adapter.in.web.security;

import java.io.IOException;

import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ProblemDetail;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import com.dndcrowler.dnd_backend.application.port.out.User.UserRepositoryPort;
import com.dndcrowler.dnd_backend.domain.model.User.UserStatus;
import com.fasterxml.jackson.databind.ObjectMapper;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.http.HttpSession;

@Component
public class BlockedUserFilter extends OncePerRequestFilter {
	private final UserRepositoryPort userRepository;
	private final ObjectMapper objectMapper;

	public BlockedUserFilter(
			UserRepositoryPort userRepository,
			ObjectMapper objectMapper) {
		this.userRepository = userRepository;
		this.objectMapper = objectMapper;
	}

	@Override
	protected void doFilterInternal(
			HttpServletRequest request,
			HttpServletResponse response,
			FilterChain filterChain) throws ServletException, IOException {
		Authentication authentication = SecurityContextHolder.getContext()
				.getAuthentication();

		if (authentication != null
				&& authentication.isAuthenticated()
				&& authentication.getPrincipal() instanceof AuthenticatedUserPrincipal principal
				&& isBlocked(principal.userId())) {
			SecurityContextHolder.clearContext();
			HttpSession session = request.getSession(false);
			if (session != null) {
				session.invalidate();
			}

			ProblemDetail problem = ProblemDetail.forStatusAndDetail(
					HttpStatus.FORBIDDEN,
					"User account is blocked");
			response.setStatus(HttpStatus.FORBIDDEN.value());
			response.setContentType(MediaType.APPLICATION_PROBLEM_JSON_VALUE);
			objectMapper.writeValue(response.getOutputStream(), problem);
			return;
		}

		filterChain.doFilter(request, response);
	}

	private boolean isBlocked(Long userId) {
		return userRepository.findById(userId)
				.map(user -> user.accountStatus() == UserStatus.BLOCKED)
				.orElse(false);
	}
}
