package com.dndcrowler.dnd_backend.adapter.in.web.auth;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.dndcrowler.dnd_backend.adapter.in.web.auth.DTO.Request.ConfirmPasswordResetRequest;
import com.dndcrowler.dnd_backend.adapter.in.web.auth.DTO.Request.RequestPasswordResetRequest;
import com.dndcrowler.dnd_backend.application.port.in.ConfirmPasswordResetUseCase;
import com.dndcrowler.dnd_backend.application.port.in.RequestPasswordResetUseCase;
import com.dndcrowler.dnd_backend.application.port.in.command.User.ConfirmPasswordResetCommand;
import com.dndcrowler.dnd_backend.application.port.in.command.User.RequestPasswordResetCommand;
import com.dndcrowler.dnd_backend.application.service.exception.InvalidPasswordResetCodeException;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/auth/password/reset")
public class PasswordResetController {
	private final RequestPasswordResetUseCase requestUseCase;
	private final ConfirmPasswordResetUseCase confirmUseCase;

	public PasswordResetController(
			RequestPasswordResetUseCase requestUseCase,
			ConfirmPasswordResetUseCase confirmUseCase) {
		this.requestUseCase = requestUseCase;
		this.confirmUseCase = confirmUseCase;
	}

	@PostMapping("/request")
	public ResponseEntity<Void> requestPasswordReset(
			@Valid @RequestBody RequestPasswordResetRequest request) {
		requestUseCase.requestPasswordReset(
				new RequestPasswordResetCommand(request.email()));
		return ResponseEntity.noContent().build();
	}

	@PostMapping("/confirm")
	public ResponseEntity<Void> confirmPasswordReset(
			@Valid @RequestBody ConfirmPasswordResetRequest request) {
		boolean confirmed = confirmUseCase.confirmPasswordReset(
				new ConfirmPasswordResetCommand(
						request.email(),
						request.code(),
						request.newPassword()));
		if (!confirmed) {
			throw new InvalidPasswordResetCodeException();
		}
		return ResponseEntity.noContent().build();
	}
}
