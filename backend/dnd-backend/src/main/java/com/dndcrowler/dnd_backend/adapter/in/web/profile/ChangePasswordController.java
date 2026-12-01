package com.dndcrowler.dnd_backend.adapter.in.web.profile;

import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.dndcrowler.dnd_backend.adapter.in.web.profile.DTO.Request.ChangePasswordRequest;
import com.dndcrowler.dnd_backend.adapter.in.web.security.AuthenticatedUserPrincipal;
import com.dndcrowler.dnd_backend.application.port.in.ChangePasswordUseCase;
import com.dndcrowler.dnd_backend.application.port.in.command.User.ChangePasswordCommand;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.enums.ParameterIn;
import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/users/me/password")
public class ChangePasswordController {
	private final ChangePasswordUseCase useCase;

	public ChangePasswordController(ChangePasswordUseCase useCase) {
		this.useCase = useCase;
	}

	@Operation(parameters = @Parameter(
			name = "X-CSRF-TOKEN",
			in = ParameterIn.HEADER,
			required = true,
			description = "Token from GET /api/auth/csrf"))
	@PutMapping
	public ResponseEntity<Void> changePassword(
			@Valid @RequestBody ChangePasswordRequest request,
			@AuthenticationPrincipal
			AuthenticatedUserPrincipal principal) {
		useCase.changePassword(new ChangePasswordCommand(
				principal.userId(),
				request.currentPassword(),
				request.newPassword()));
		return ResponseEntity.noContent().build();
	}
}
