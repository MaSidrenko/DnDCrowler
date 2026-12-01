package com.dndcrowler.dnd_backend.adapter.in.web.profile;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.http.ProblemDetail;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.multipart.MaxUploadSizeExceededException;
import org.springframework.web.multipart.support.MissingServletRequestPartException;

import com.dndcrowler.dnd_backend.application.service.exception.AvatarNotFoundException;
import com.dndcrowler.dnd_backend.application.service.exception.AvatarStorageException;
import com.dndcrowler.dnd_backend.application.service.exception.InvalidAvatarException;
import com.dndcrowler.dnd_backend.application.service.exception.UserNotFoundException;

@RestControllerAdvice(assignableTypes = UserProfileController.class)
public class UserProfileExceptionHandler {
	private static final Logger log = LoggerFactory.getLogger(
			UserProfileExceptionHandler.class);

	@ExceptionHandler({
			UserNotFoundException.class,
			AvatarNotFoundException.class
	})
	public ResponseEntity<ProblemDetail> handleNotFound(
			RuntimeException exception) {
		return problem(HttpStatus.NOT_FOUND, exception.getMessage());
	}

	@ExceptionHandler({
			InvalidAvatarException.class,
			IllegalArgumentException.class,
			MissingServletRequestPartException.class
	})
	public ResponseEntity<ProblemDetail> handleBadRequest(
			Exception exception) {
		return problem(HttpStatus.BAD_REQUEST, exception.getMessage());
	}

	@ExceptionHandler(MaxUploadSizeExceededException.class)
	public ResponseEntity<ProblemDetail> handleTooLarge() {
		return problem(
				HttpStatus.CONTENT_TOO_LARGE,
				"Avatar size must not exceed 5 MB");
	}

	@ExceptionHandler(AvatarStorageException.class)
	public ResponseEntity<ProblemDetail> handleStorageFailure(
			AvatarStorageException exception) {
		log.error("Avatar storage operation failed", exception);
		return problem(
				HttpStatus.INTERNAL_SERVER_ERROR,
				"Avatar storage is temporarily unavailable");
	}

	private ResponseEntity<ProblemDetail> problem(
			HttpStatus status,
			String detail) {
		return ResponseEntity.status(status)
				.body(ProblemDetail.forStatusAndDetail(
						status,
						detail));
	}
}
