package com.dndcrowler.dnd_backend.adapter.in.web.admin.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record ModerationReasonRequest(
		@NotBlank @Size(max = 1000) String reason) {
}
