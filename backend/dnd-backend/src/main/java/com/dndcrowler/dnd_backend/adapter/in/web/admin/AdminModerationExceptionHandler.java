package com.dndcrowler.dnd_backend.adapter.in.web.admin;

import org.springframework.http.HttpStatus;
import org.springframework.http.ProblemDetail;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

import com.dndcrowler.dnd_backend.application.service.exception.AdminAccessDeniedException;
import com.dndcrowler.dnd_backend.application.service.exception.AdminSelfModerationException;
import com.dndcrowler.dnd_backend.application.service.exception.CampaignNotFoundException;
import com.dndcrowler.dnd_backend.application.service.exception.ProtectedAdminAccountException;
import com.dndcrowler.dnd_backend.application.service.exception.UserNotFoundException;
import com.dndcrowler.dnd_backend.domain.exception.campaign.InvalidCampaignModerationStateException;
import com.dndcrowler.dnd_backend.domain.exception.user.InvalidUserModerationStateException;

@RestControllerAdvice(assignableTypes = AdminModerationController.class)
public class AdminModerationExceptionHandler {
	@ExceptionHandler({
			UserNotFoundException.class,
			CampaignNotFoundException.class
	})
	public ResponseEntity<ProblemDetail> handleNotFound(
			RuntimeException exception) {
		return problem(HttpStatus.NOT_FOUND, exception);
	}

	@ExceptionHandler({
			AdminAccessDeniedException.class,
			ProtectedAdminAccountException.class
	})
	public ResponseEntity<ProblemDetail> handleForbidden(
			RuntimeException exception) {
		return problem(HttpStatus.FORBIDDEN, exception);
	}

	@ExceptionHandler({
			AdminSelfModerationException.class,
			InvalidUserModerationStateException.class,
			InvalidCampaignModerationStateException.class
	})
	public ResponseEntity<ProblemDetail> handleConflict(
			RuntimeException exception) {
		return problem(HttpStatus.CONFLICT, exception);
	}

	@ExceptionHandler(IllegalArgumentException.class)
	public ResponseEntity<ProblemDetail> handleBadRequest(
			IllegalArgumentException exception) {
		return problem(HttpStatus.BAD_REQUEST, exception);
	}

	private ResponseEntity<ProblemDetail> problem(
			HttpStatus status,
			RuntimeException exception) {
		return ResponseEntity.status(status)
				.body(ProblemDetail.forStatusAndDetail(
						status,
						exception.getMessage()));
	}
}
