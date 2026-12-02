package com.dndcrowler.dnd_backend.adapter.in.bootstrap;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.stereotype.Component;

import com.dndcrowler.dnd_backend.application.port.in.AdminBootstrapUseCase;

@Component
public class AdminAccountBootstrap implements ApplicationRunner {
	private final AdminBootstrapUseCase useCase;
	private final String administratorEmail;

	public AdminAccountBootstrap(
			AdminBootstrapUseCase useCase,
			@Value("${app.admin.bootstrap-email:}") String administratorEmail) {
		this.useCase = useCase;
		this.administratorEmail = administratorEmail;
	}

	@Override
	public void run(ApplicationArguments arguments) {
		if (administratorEmail == null || administratorEmail.isBlank()) {
			return;
		}
		useCase.ensureAdministrator(administratorEmail.trim());
	}
}
