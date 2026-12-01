package com.dndcrowler.dnd_backend.adapter.in.web.auth;

import org.springframework.http.HttpStatus;
import org.springframework.http.ProblemDetail;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

import com.dndcrowler.dnd_backend.adapter.in.web.profile.ChangePasswordController;
import com.dndcrowler.dnd_backend.application.exception.InvalidNewPasswordException;
import com.dndcrowler.dnd_backend.application.exception.InvalidPasswordResetRequestException;
import com.dndcrowler.dnd_backend.application.service.exception.InvalidCurrentPasswordException;
import com.dndcrowler.dnd_backend.application.service.exception.InvalidPasswordResetCodeException;
import com.dndcrowler.dnd_backend.application.service.exception.PasswordReuseException;

@RestControllerAdvice(assignableTypes = {
		ChangePasswordController.class,
		PasswordResetController.class
})
public class PasswordExceptionHandler {
	@ExceptionHandler({
			InvalidCurrentPasswordException.class,
			InvalidPasswordResetCodeException.class,
			InvalidPasswordResetRequestException.class,
			InvalidNewPasswordException.class
	})
	public ResponseEntity<ProblemDetail> handleBadRequest(
			RuntimeException exception) {
		return problem(HttpStatus.BAD_REQUEST, exception.getMessage());
	}

	@ExceptionHandler(PasswordReuseException.class)
	public ResponseEntity<ProblemDetail> handlePasswordReuse(
			PasswordReuseException exception) {
		return problem(HttpStatus.CONFLICT, exception.getMessage());
	}

	private ResponseEntity<ProblemDetail> problem(
			HttpStatus status,
			String detail) {
		return ResponseEntity.status(status)
				.body(ProblemDetail.forStatusAndDetail(status, detail));
	}
}
