package com.dndcrowler.dnd_backend.adapter.in.web.auth.DTO.Request;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record ConfirmPasswordResetRequest(
		@NotBlank
		@Email
		String email,
		@NotBlank
		@Pattern(regexp = "\\d{6}")
		String code,
		@NotBlank
		@Size(min = 8, max = 72)
		String newPassword) {
	@Override
	public String toString() {
		return "ConfirmPasswordResetRequest[email=" + email
				+ ", code=[REDACTED], newPassword=[REDACTED]]";
	}
}
