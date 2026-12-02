package com.dndcrowler.dnd_backend.adapter.in.bootstrap;

import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.boot.DefaultApplicationArguments;

import com.dndcrowler.dnd_backend.application.port.in.AdminBootstrapUseCase;

@ExtendWith(MockitoExtension.class)
class AdminAccountBootstrapTest {
	@Mock
	AdminBootstrapUseCase useCase;

	@Test
	void doesNothingWhenEmailIsBlank() {
		new AdminAccountBootstrap(useCase, "   ")
				.run(new DefaultApplicationArguments());

		verifyNoInteractions(useCase);
	}

	@Test
	void trimsConfiguredEmail() {
		new AdminAccountBootstrap(useCase, "  admin@example.com  ")
				.run(new DefaultApplicationArguments());

		verify(useCase).ensureAdministrator("admin@example.com");
	}
}
