package com.dndcrowler.dnd_backend.adapter.in.web.profile.DTO.Request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record UpdateProfileRequest(
		@NotBlank
		@Size(max = 255)
		String username) {
}
