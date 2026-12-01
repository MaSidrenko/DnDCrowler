package com.dndcrowler.dnd_backend.adapter.in.web.admin.dto;

import java.util.List;
import java.util.function.Function;

import com.dndcrowler.dnd_backend.application.model.PageResult;

public record PageResponse<T>(
		List<T> content,
		int page,
		int size,
		long totalElements,
		int totalPages) {
	public PageResponse {
		content = List.copyOf(content);
	}

	public static <S, T> PageResponse<T> from(
			PageResult<S> result,
			Function<S, T> mapper) {
		return new PageResponse<>(
				result.content().stream().map(mapper).toList(),
				result.page(),
				result.size(),
				result.totalElements(),
				result.totalPages());
	}
}
